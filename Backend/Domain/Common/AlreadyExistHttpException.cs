namespace Domain.Common;

public class AlreadyExistHttpException(string message) : HttpException(message, 400);