namespace WebApi.Middleware;

[AttributeUsage(AttributeTargets.Method | AttributeTargets.Class)]
public class SkipAuthenticationAttribute : Attribute
{
}
