namespace StockTraderBackend.Users;

public class UserRepository
{
    // In memory array for storage until we establish a DB
    public List<User> users { get; set; } = new List<User>();

    public void addUser(User user)
    {
        users.Add(user);
    }

    public User? getUserById(Guid userId)
    {
        return users.Find(user => user.userId == userId);
    }

    public User? getUserByEmail(string email)
    {
        return users.Find(user => user.email == email);
    }

    public User? getUserByUsername(string username)
    {
        return users.Find(user => user.username == username);
    }

    public List<User> getUsers()
    {
        return users;
    }

    public void updateUser(User user)
    {
        var index = users.FindIndex(u => u.userId == user.userId);
        if (index >= 0)
        {
            users[index] = user;
        }
    }

    public void deleteByUserId(Guid userId)
    {
        User? old = users.Find(user => user.userId == userId);
        if (old == null)
        {
            // error? idk exceptions in c# yet
        }
        users.Remove(old);
    }

    public void deleteUser(User user)
    {
        users.Remove(user);
    }
}