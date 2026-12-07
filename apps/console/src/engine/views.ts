// What each audience may see (spec §2.8). The server sends screens these, never the state.
//
// The rule for this file: copy the fields you mean to show, one by one. Never spread a
// participant, a question, a run or the exercise into a view, or something added to them
// later (or the correct answer today) goes out with it.

import type { HostState, PlayerState, TvState } from "@lo-quiz/shared";
import { standings } from "./standings";
import type { GameState, Participant, QuestionRun, Session } from "./types";

type InSession = Exclude<GameState, { phase: "idle" | "loaded" }>;

const members = ({ participants }: Session) => participants.filter((p) => !p.removed);

const groups = (state: Session) =>
    state.settings.groupNames.map((name, index) => ({
        name,
        members: members(state).filter((p) => p.groupIndex === index).length,
    }));

function lobby(state: Session) {
    // No memory verse: a question may be about it.
    const { title, date, lessonNo, lessonTopic, biblePassage } = state.exercise.exercise;
    const { churchName, logoUrl, logoWideUrl } = state.exercise.branding;
    return {
        screen: "lobby" as const,
        exercise: { title, date, lessonNo, lessonTopic, biblePassage },
        branding: { churchName, logoUrl, logoWideUrl },
        registered: members(state).length,
        groups: groups(state),
    };
}

function questionAt(state: Session, index: number) {
    const question = state.exercise.questions[index];
    if (!question) throw new Error(`The exercise has no question ${index}`);
    return question;
}

function latestRun(state: Session): QuestionRun {
    const run = state.runs.at(-1);
    if (!run) throw new Error("No question has run");
    return run;
}

// The question about to open.
const upcoming = (state: Session) => ({
    screen: "question_ready" as const,
    index: state.runs.length,
    total: state.exercise.questions.length,
});

const getReady = (state: InSession & { phase: "question_ready" }) => ({
    ...upcoming(state),
    startsAt: state.opensAt,
});

/** The screen that "Paused" goes over. */
function behindPause(state: InSession & { phase: "paused" }, reveal: boolean) {
    switch (state.resumeTo) {
        case "lobby":
            return lobby(state);
        case "question_ready":
            return upcoming(state);
        case "question_closed":
            return closedQuestion(state, reveal);
    }
}

/** The question without its answer. */
function openQuestion(state: Session) {
    const run = latestRun(state);
    const { type, prompt, options, imageUrl } = questionAt(state, run.questionIndex);
    return {
        screen: "question_open" as const,
        index: run.questionIndex,
        total: state.exercise.questions.length,
        type,
        prompt,
        options: [...options],
        imageUrl,
        endsAt: run.endsAt,
    };
}

function answerCount(run: QuestionRun) {
    return {
        answered: Object.keys(run.answers).length,
        eligible: Object.keys(run.eligible).length,
    };
}

function table(state: InSession) {
    return standings(state).map(({ groupIndex, total, position }) => ({
        groupIndex,
        name: state.settings.groupNames[groupIndex] ?? "",
        total,
        position,
    }));
}

/** `reveal` decides whether the correct option goes in. */
function closedQuestion(state: InSession, reveal: boolean) {
    const run = latestRun(state);
    const question = questionAt(state, run.questionIndex);
    const chosen = Object.values(run.answers).map((a) => a.option);
    const results = standings(state);

    return {
        screen: "question_closed" as const,
        index: run.questionIndex,
        total: state.exercise.questions.length,
        type: question.type,
        prompt: question.prompt,
        options: [...question.options],
        distribution: question.options.map((_, i) => chosen.filter((o) => o === i).length),
        skipped: run.skipped,
        ...(reveal && question.correctIndex !== null ? { correct: question.correctIndex } : {}),
        // In group order. null shows as "—".
        groupScores: state.settings.groupNames.map(
            (_, i) => results.find((r) => r.groupIndex === i)?.perQuestion.at(-1) ?? null,
        ),
        standings: table(state),
    };
}

// A skipped question's answer is not revealed: it may be why the host skipped it.
const revealed = (state: Session) => {
    const run = state.runs.at(-1);
    return run?.revealMode === "answer_and_stats" && !run.skipped;
};

function ended(state: InSession) {
    const all = table(state);
    return {
        screen: "ended" as const,
        standings: all,
        podium: all.filter((group) => group.position <= 3),
    };
}

/** The TV: groups only, never a person. */
export function tvView(state: GameState): TvState {
    if (state.phase === "idle" || state.phase === "loaded") return { screen: "waiting" as const };

    const sound = state.settings.tvSound;
    switch (state.phase) {
        case "lobby":
            return { ...lobby(state), sound };
        case "question_ready":
            return { ...getReady(state), sound };
        case "question_open":
            return { ...openQuestion(state), ...answerCount(latestRun(state)), sound };
        case "question_closed":
            return { ...closedQuestion(state, revealed(state)), sound };
        case "paused":
            return { ...behindPause(state, revealed(state)), paused: true, sound };
        case "ended":
        case "submitted":
            return ended(state);
    }
}

function ownResult(state: Session, participant: Participant) {
    const run = latestRun(state);
    const { correctIndex } = questionAt(state, run.questionIndex);
    const eligible = Object.hasOwn(run.eligible, participant.id);
    const answer = run.answers[participant.id];
    const scored = eligible && correctIndex !== null && !run.skipped;

    return {
        eligible,
        answered: answer !== undefined,
        // No answer counts as wrong. Left out when the reveal is stats only.
        ...(revealed(state) && scored ? { correct: answer?.option === correctIndex } : {}),
    };
}

/** One student's phone: the room's information, plus their own and nobody else's. */
export function playerView(state: GameState, participantId: string | null): PlayerState {
    if (state.phase === "idle" || state.phase === "loaded") return { screen: "waiting" as const };

    const participant = state.participants.find((p) => p.id === participantId);
    if (!participant) return { screen: "join" as const };
    if (participant.removed) return { screen: "removed" as const };

    const { fullName, groupIndex } = participant;
    const over = state.phase === "ended" || state.phase === "submitted";
    if (groupIndex === null && !over) {
        return {
            screen: "choose_group" as const,
            // Matches when `choose_group` is accepted: not around a question.
            canChoose: state.phase !== "question_ready" && state.phase !== "question_open",
            groups: groups(state),
        };
    }

    const you = {
        fullName,
        group: groupIndex === null ? null : (state.settings.groupNames[groupIndex] ?? null),
    };
    const position = () =>
        standings(state).find((r) => r.groupIndex === groupIndex)?.position ?? null;

    switch (state.phase) {
        case "lobby":
            return { screen: "lobby" as const, you };
        case "question_ready":
            return { ...getReady(state), you };
        case "question_open": {
            const run = latestRun(state);
            return {
                ...openQuestion(state),
                you: {
                    ...you,
                    canAnswer: Object.hasOwn(run.eligible, participant.id),
                    // Their own choice, for "Locked in". Not whether it is right.
                    option: run.answers[participant.id]?.option ?? null,
                },
            };
        }
        case "question_closed":
            return {
                ...closedQuestion(state, revealed(state)),
                you: { ...you, ...ownResult(state, participant), position: position() },
            };
        case "paused":
            return { screen: "paused" as const, you };
        case "ended":
        case "submitted":
            return { ...ended(state), you: { ...you, position: position() } };
    }
}

// Enough to tell two people with the same name apart, without showing their numbers.
const roster = (state: Session) =>
    members(state).map(({ id, fullName, groupIndex, phone }) => ({
        id,
        fullName,
        groupIndex,
        phoneEnd: phone.slice(-4),
    }));

function hostScreen(state: InSession) {
    switch (state.phase) {
        case "lobby":
            return lobby(state);
        case "question_ready":
            return getReady(state);
        case "question_open": {
            const run = latestRun(state);
            const { correctIndex } = questionAt(state, run.questionIndex);
            return {
                ...openQuestion(state),
                ...answerCount(run),
                byGroup: state.settings.groupNames.map((_, i) => {
                    const ids = Object.keys(run.eligible).filter((id) => run.eligible[id] === i);
                    return {
                        answered: ids.filter((id) => Object.hasOwn(run.answers, id)).length,
                        eligible: ids.length,
                    };
                }),
                ...(correctIndex !== null ? { correct: correctIndex } : {}),
            };
        }
        case "question_closed":
            return closedQuestion(state, true);
        case "paused":
            return { ...behindPause(state, true), paused: true };
        case "ended":
        case "submitted":
            return ended(state);
    }
}

/** The game dashboard: the correct answer and who is here, but never anyone's results. */
export function hostView(state: GameState): HostState {
    if (state.phase === "idle" || state.phase === "loaded") return { screen: "waiting" as const };

    return {
        ...hostScreen(state),
        settings: structuredClone(state.settings),
        groupLimits: {
            min: state.exercise.exercise.groupMin,
            max: state.exercise.exercise.groupMax,
        },
        participants: roster(state),
    };
}
