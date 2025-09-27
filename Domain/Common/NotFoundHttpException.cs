namespace Domain.Common;

public class NotFoundHttpException(string message) : HttpException(message, 404);