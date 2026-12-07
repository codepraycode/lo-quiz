"use client";

import { Stepper, type StepperProps } from "@lo-quiz/ui";
import { useState } from "react";

/** A `Stepper` for a plain form: it keeps its own number and sends it under `name`. */
export function FormStepper({
    initial,
    ...props
}: Omit<StepperProps, "value" | "onChange"> & { initial: number }) {
    const [value, setValue] = useState(initial);
    return <Stepper {...props} value={value} onChange={setValue} />;
}
