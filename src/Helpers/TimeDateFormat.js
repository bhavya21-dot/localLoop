export const formatTimeLabel = isoString => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
};

export const formatVideoTime = duration => {
  const safeSec = Math.max(0, Math.floor(Number(duration) || 0));
  const mins = Math.floor(safeSec / 60);
  const secs = safeSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

export const formatRelativeTime = isoString => {
  if (!isoString) return 'Just now';
  const createdTime = new Date(isoString).getTime();
  if (Number.isNaN(createdTime)) return 'Just now';

  const diffSeconds = Math.max(
    0,
    Math.floor((Date.now() - createdTime) / 1000),
  );
  if (diffSeconds < 60) return 'Just now';

  const diffMins = Math.floor(diffSeconds / 60);
  if (diffMins < 60)
    return `${diffMins} ${diffMins === 1 ? 'min' : 'mins'} ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24)
    return `${diffHours} ${diffHours === 1 ? 'hr' : 'hrs'} ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30)
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;

  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths} ${diffMonths === 1 ? 'mo' : 'mos'} ago`;
};
