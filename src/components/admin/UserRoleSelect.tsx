'use client';

import { useState, useTransition } from 'react';
import { USER_ROLE_LABELS, USER_ROLES, type UserRole } from '@/domain/user-role';
import { INITIAL_FORM_STATE, type FormState } from '@/lib/form-state';
import { setUserRoleAction } from '@/server/actions/admin-actions';
import { FormStatusMessage } from '@/components/ui/FormStatusMessage';

interface UserRoleSelectProps {
  userId: string;
  role: UserRole;
  disabled: boolean;
}

export function UserRoleSelect({ userId, role, disabled }: UserRoleSelectProps) {
  const [feedback, setFeedback] = useState<FormState>(INITIAL_FORM_STATE);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-1">
      <select
        value={role}
        disabled={disabled || isPending}
        aria-label="Rol"
        onChange={(event) => {
          const nextRole = event.target.value;
          startTransition(async () => setFeedback(await setUserRoleAction(userId, nextRole)));
        }}
        className="form-input py-1.5"
      >
        {USER_ROLES.map((option) => (
          <option key={option} value={option}>
            {USER_ROLE_LABELS[option]}
          </option>
        ))}
      </select>
      {feedback.status === 'error' && <FormStatusMessage state={feedback} />}
    </div>
  );
}
