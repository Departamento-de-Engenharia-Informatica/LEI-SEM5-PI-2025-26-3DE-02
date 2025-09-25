namespace Backend.Domain.Staff
{
    public class QualificationId
    {
        public string Value { get; }
        public QualificationId(string value)
        {
            if (string.IsNullOrWhiteSpace(value))
                throw new ArgumentException("QualificationId is required");
            Value = value;
        }
        public override string ToString() => Value;
    }
}