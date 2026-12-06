export interface FormState {
  status: 'idle' | 'success' | 'error';
  message?: string;
  errors?: Partial<Record<string, string>>;
}

export type MoneyAccountFormState = Omit<FormState, 'status'> & (
  | { status: 'idle' | 'error' }
  | { status: 'success'; accountId: string }
);

export const INITIAL_FORM_STATE: FormState = { status: 'idle' };
