using Domain.Common;

namespace Domain.Auth;

public class ForbiddenException : HttpException
{
    public ForbiddenException(string message) : base(message, 403)
    {
    }
}
