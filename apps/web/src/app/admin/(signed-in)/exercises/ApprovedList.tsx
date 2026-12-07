"use client";

import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Icon } from "@lo-quiz/ui";
import { type ReactNode, useOptimistic, useState, useTransition } from "react";

export type ApprovedItem = { id: string; prompt: string; content: ReactNode };

type Props = {
    items: ApprovedItem[];
    reorder: (ids: string[]) => Promise<string | null>;
};

/** The questions in playing order. Drag one by its handle, or use the keyboard on it. */
export function ApprovedList({ items, reorder }: Props) {
    // Shows the new order at once. If saving fails, the server's order comes back by itself.
    const [shown, show] = useOptimistic(items);
    const [, start] = useTransition();
    const [problem, setProblem] = useState<string | null>(null);
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    function drop({ active, over }: DragEndEvent) {
        if (!over || active.id === over.id) return;
        const from = shown.findIndex((item) => item.id === active.id);
        const to = shown.findIndex((item) => item.id === over.id);
        const next = arrayMove(shown, from, to);

        setProblem(null);
        start(async () => {
            show(next);
            try {
                setProblem(await reorder(next.map((item) => item.id)));
            } catch {
                setProblem("Couldn't save the new order. Check your connection and try again.");
            }
        });
    }

    return (
        <>
            {problem && (
                <p role="alert" className="mt-2 text-emberink">
                    {problem}
                </p>
            )}
            {/* A fixed id keeps the server's and the browser's markup the same. */}
            <DndContext
                id="approved-questions"
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={drop}
            >
                <SortableContext items={shown} strategy={verticalListSortingStrategy}>
                    <ol className="mt-1 divide-y divide-ink/10">
                        {shown.map((item, index) => (
                            <Row key={item.id} item={item} number={index + 1} />
                        ))}
                    </ol>
                </SortableContext>
            </DndContext>
        </>
    );
}

function Row({ item, number }: { item: ApprovedItem; number: number }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: item.id });

    return (
        <li
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            className={`flex items-start gap-2 py-3 ${
                isDragging ? "relative z-10 rounded-lg bg-ink/[0.08] shadow-raised" : ""
            }`}
        >
            {/* The place in the quiz, with the handle under it: a narrow strip, so the question
                gets the width. */}
            <div className="flex w-8 shrink-0 flex-col items-center gap-1.5">
                <span className="font-display text-lg font-bold leading-none text-royal">
                    {number}
                </span>
                <button
                    type="button"
                    ref={setActivatorNodeRef}
                    {...attributes}
                    {...listeners}
                    aria-label={`Move question ${number}: ${item.prompt}`}
                    title="Drag to change the order"
                    // Without `touch-none` a phone scrolls the page instead of dragging.
                    className="flex h-9 w-8 cursor-grab touch-none items-center justify-center rounded-lg bg-ink/[0.06] text-mist transition hover:bg-royal/10 hover:text-royal active:cursor-grabbing"
                >
                    <Icon name="grip" />
                </button>
            </div>
            <div className="min-w-0 flex-1">{item.content}</div>
        </li>
    );
}
