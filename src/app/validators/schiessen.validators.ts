import type { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Das Datum darf nicht in der Zukunft liegen. */
export function keinZukunftsdatum(control: AbstractControl<string | null>): ValidationErrors | null {
  if (!control.value) return null;
  const heute = new Date().toISOString().slice(0, 10);
  return control.value > heute ? { zukunft: true } : null;
}

/** Die Punkte dürfen das Maximum des gewählten Programms nicht überschreiten. */
export function punkteImBereich(maxPunkte: () => number | null): ValidatorFn {
  return (control: AbstractControl<number | null>): ValidationErrors | null => {
    const max = maxPunkte();
    if (control.value === null || max === null) return null;
    return control.value > max ? { zuViele: { max } } : null;
  };
}
