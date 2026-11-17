export const GLOBAL = {
  refreshToken: '',
  userToken: '',
};

export const isNewerVersion = (serverVersion, currentVersion) => {
  const serverParts = serverVersion.split('.').map(Number);
  const currentParts = currentVersion.split('.').map(Number);

  for (let i = 0; i < Math.max(serverParts.length, currentParts.length); i++) {
    const s = serverParts[i] || 0;
    const c = currentParts[i] || 0;

    if (s > c) return true;
    if (s < c) return false;
  }
  return false;
};
