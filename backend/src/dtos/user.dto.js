// Simple DTO to expose safe user fields
function toUserDTO(user) {
  if (!user) return null;
  return {
    id: String(user._id),
    name: user.name || '',
    email: user.email,
    role: user.role,
    isVerified: !!user.isVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

module.exports = { toUserDTO };