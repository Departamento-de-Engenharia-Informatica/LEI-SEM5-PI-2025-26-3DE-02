using Domain.Common;

namespace Domain.Auth;

public class UnauthorizedException : HttpException
{
    public UnauthorizedException(string message) : base(message, 401)
    {
    }
}
