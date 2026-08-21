export const getAvatarText = (fullName: string): string => {
  const avatarText = fullName.trim().split(" ");
  const displayAvatar = (avatarText.at(-1) ?? "").charAt(0).toUpperCase();
  return displayAvatar;
};
