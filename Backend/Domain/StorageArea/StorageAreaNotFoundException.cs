namespace Domain.StorageArea;

public class StorageAreaNotFoundException : Exception
{
    public StorageAreaNotFoundException(string message) : base(message)
    {
    }
}
