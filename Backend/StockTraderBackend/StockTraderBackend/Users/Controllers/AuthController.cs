using Microsoft.AspNetCore.Mvc;
using StockTraderBackend.Users.HelperClasses;

namespace StockTraderBackend.Users.Controllers;
[ApiController]
[Route("auth")]
public class AuthController : ControllerBase
{
    private readonly UserRepository _userRepository;
    
    public AuthController(UserRepository userRepository)
    {
        _userRepository = userRepository;
    }
    
    // POST /users
    [HttpPost("register", Name = "RegisterUser")]
    public ActionResult<User> RegisterUser([FromBody] RegisterUserRequest request)
    {
        var user = new User(request.username, request.password, request.email);

        _userRepository.addUser(user);

        // 201 Created + returned object
        return Created("", user);
    }

    [HttpPost("login", Name = "Login")]
    public ActionResult<User> Login([FromBody] LoginRequest request)
    {
        User? u;
        if (request.email != null)
        {
            u = _userRepository.getUserByEmail(request.email);
        }
        else if (request.username != null)
        {
            u = _userRepository.getUserByUsername(request.username);
        }
        else
        {
            return Unauthorized();
        }
        if (u == null || u.password != request.password)
        {
            return Unauthorized();
        }
        return Ok(u);
    }
}