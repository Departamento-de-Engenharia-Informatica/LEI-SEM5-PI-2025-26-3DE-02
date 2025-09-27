namespace Domain.Staff;

public class QualificationAlreadyExistsException(string code) : Exception($"Qualification with code '{code}' already exists.");