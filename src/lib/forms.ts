/** After a failed submit, put the cursor on the first field marked wrong. The mark appears with the next paint. */
export const focusFirstError = (form: HTMLElement) => requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
