namespace Domain.Staff;

using Shared;

/// <summary>
/// Identificador tipado para Qualification, encapsulando um Guid internamente.
/// </summary>
public class QualificationId : EntityId
{
    /// <summary>
    /// Constrói um QualificationId a partir de um Guid.
    /// </summary>
    public QualificationId(System.Guid value) : base(value)
    {
    }

    /// <summary>
    /// Constrói um QualificationId a partir de uma string que representa um Guid.
    /// </summary>
    public QualificationId(string value) : base(value)
    {
    }

    protected override object createFromString(string text)
    {
        return System.Guid.Parse(text);
    }

    /// <summary>
    /// Representação em string do identificador (Guid).
    /// </summary>
    public override string AsString()
    {
        return ((System.Guid)ObjValue).ToString();
    }
}
 