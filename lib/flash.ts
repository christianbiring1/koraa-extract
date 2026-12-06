const okMessages: Record<string, string> = {
  "month-saved": "Monthly plan saved.",
  "expense-added": "Expense added.",
  "expense-deleted": "Expense deleted.",
  "expense-updated": "Expense updated.",
  "profile-saved": "Profile updated.",
  "password-changed": "Password changed.",
  "user-created": "Account created.",
  "password-reset": "Password reset. Their active sessions were signed out.",
  "own-password-reset": "Your password was updated.",
  "admin-updated": "Admin access updated.",
  "user-deleted": "Account deleted.",
};

const errorMessages: Record<string, string> = {
  month: "Could not save the month. Check the month and salary.",
  expense: "Could not add the expense. Check the details and try again.",
  transaction: "Could not update that expense.",
  "invalid-profile": "Your name must be between 2 and 40 characters.",
  "name-taken": "That name is already taken.",
  "update-profile": "Could not update your profile.",
  "invalid-password": "Your password must be between 8 and 72 characters.",
  "update-password": "Could not update the password.",
  "wrong-password": "Your current password is incorrect.",
  "invalid-user":
    "The name must be 2–40 characters and the password 8–72 characters.",
  "create-user": "Could not create the account.",
  "user-missing": "That account could not be found.",
  "reset-password": "Could not reset the password.",
  "self-admin": "You cannot change your own admin access.",
  "toggle-admin": "Could not update admin access.",
  "self-delete": "You cannot delete your own account.",
  "delete-user": "Could not delete the account.",
};

export function okMessage(code: string | undefined): string | null {
  return code ? (okMessages[code] ?? null) : null;
}

export function errorMessage(code: string | undefined): string | null {
  return code ? (errorMessages[code] ?? null) : null;
}
