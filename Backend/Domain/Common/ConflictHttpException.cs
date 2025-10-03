namespace Domain.Common;

public class ConflictHttpException(string message) : HttpException(message, 409);