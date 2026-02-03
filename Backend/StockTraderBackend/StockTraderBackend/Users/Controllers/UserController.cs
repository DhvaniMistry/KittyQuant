using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using StockTraderBackend.Users.HelperClasses;

namespace StockTraderBackend.Users.Controllers;

[ApiController]
[Route("users")]
public class UserController : ControllerBase
{
    private UserRepository _userRepository;

    public UserController(UserRepository userRepository)
    {
        _userRepository = userRepository;
    }
    
    [HttpGet(Name = "GetUsers")]
    public IEnumerable<User> Get()
    {
        return _userRepository.getUsers();
    }
    
    // POST /users
    [HttpPost(Name = "AddUser")]
    public ActionResult<User> RegisterUser([FromBody] RegisterUserRequest request)
    {
        var user = new User
        {
            userId = Guid.NewGuid(),
            username = request.username,
            email = request.email,
            password = request.password,
        };

        _userRepository.addUser(user);

        // 201 Created + returned object
        return Created("", user);
    }

    [HttpPut(Name = "UpdateUser/{userId}")]
    public ActionResult<User> UpdateUser([FromRoute] Guid userId, [FromBody] User user)
    {
        User? old = _userRepository.getUserById(userId);
        if (old == null)
        {
            return NotFound();
        }
        _userRepository.updateUser(user);
        return Ok("");
    }

    [HttpDelete("{userId}")]
    public ActionResult DeleteUser([FromRoute] Guid userId)
    {
        User? old = _userRepository.getUserById(userId);
        if (old == null)
        {
            return NotFound();
        }
        _userRepository.deleteUser(old);
        return NoContent();
    }
}