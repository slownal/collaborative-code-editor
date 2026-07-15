

interface UserListProps {
  users: any[];
  currentUser: { id: string; name: string; color: string };
}

export default function UserList({ users, currentUser }: UserListProps) {
  return (
    <div className="user-list">
      <div className="user-item">
        <div className="user-avatar" style={{ backgroundColor: currentUser.color }}>
          {currentUser.name.charAt(0).toUpperCase()}
        </div>
        <div className="user-name">{currentUser.name} (You)</div>
      </div>
      
      {users.map(u => (
        <div key={u.userId} className="user-item">
          <div className="user-avatar" style={{ backgroundColor: u.color }}>
            {u.name.charAt(0).toUpperCase()}
          </div>
          <div className="user-name">{u.name}</div>
        </div>
      ))}
    </div>
  );
}
