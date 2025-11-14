using Domain.Auth;

namespace WebApi.Filters;

[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class, AllowMultiple = true)]
public class AuthorizeRoleAttribute : Attribute
{
    public string[] Roles { get; }

    public AuthorizeRoleAttribute(params string[] roles)
    {
        if (roles == null || roles.Length == 0)
        {
            throw new ArgumentException("At least one role must be specified", nameof(roles));
        }
        Roles = roles;
    }

    public bool HasRequiredRole(string? userRole)
    {
        if (string.IsNullOrWhiteSpace(userRole))
        {
            return false;
        }

        return Roles.Any(requiredRole => 
            string.Equals(requiredRole, userRole, StringComparison.OrdinalIgnoreCase));
    }
}
