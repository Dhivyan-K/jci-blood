export const MIN_PASSWORD_LENGTH = 6;

const passwordRule = (password) => {
  if (!password) return 'Please enter a password';
  if (password.length < MIN_PASSWORD_LENGTH)
    return `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  return undefined;
};

export function validateRegister({ fullName, username, password, confirmPassword }) {
  const errors = {};

  if (!fullName.trim()) errors.fullName = 'Tell us your full name';
  if (!username.trim()) errors.username = 'Pick a username';

  const passwordError = passwordRule(password);
  if (passwordError) errors.password = passwordError;

  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password';
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords don’t match yet';

  return errors;
}

export function validateLogin({ username, password }) {
  const errors = {};

  if (!username.trim()) errors.username = 'Enter your username';

  const passwordError = passwordRule(password);
  if (passwordError) errors.password = passwordError;

  return errors;
}
