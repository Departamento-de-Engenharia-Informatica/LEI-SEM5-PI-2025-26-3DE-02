namespace Domain.Common;

public class BadRequestHttpException(string message) : HttpException(message, 400);