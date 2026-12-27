export function isOwner(user) {
  return user?.role === 'owner' || user?.role === 'admin'
}
