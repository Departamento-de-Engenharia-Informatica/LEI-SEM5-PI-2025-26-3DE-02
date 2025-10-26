namespace Domain.StorageArea;

using Domain.Shared;
using System.Text.Json;
using System.Text.Json.Serialization;

[JsonConverter(typeof(StorageAreaIdJsonConverter))]
/// <summary>
/// Identificador tipado para StorageArea (envolve Guid internamente).
/// Fornece conversão para string e geração de novos Ids.
/// </summary>
public sealed class StorageAreaId : EntityId
{
    private StorageAreaId() : base(Guid.Empty) { }

    public StorageAreaId(Guid value) : base(value) { }

    public StorageAreaId(string value) : base(value) { }

    protected override object createFromString(string text)
    {
        return Guid.Parse(text);
    }

    public override string AsString()
    {
        return ((Guid)ObjValue).ToString();
    }
    
    /// <summary>
    /// Obtém o valor interno como Guid.
    /// </summary>
    public Guid AsGuid()
    {
        return (Guid)ObjValue;
    }

    /// <summary>
    /// Gera um novo StorageAreaId com Guid aleatório.
    /// </summary>
    public static StorageAreaId NewId() => new(Guid.NewGuid());
}

/// <summary>
/// Conversor JSON para serializar/deserializar StorageAreaId como string de Guid.
/// </summary>
public class StorageAreaIdJsonConverter : JsonConverter<StorageAreaId>
{
    public override StorageAreaId Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var guidString = reader.GetString();
        return guidString != null ? new StorageAreaId(Guid.Parse(guidString)) : new StorageAreaId(Guid.Empty);
    }

    public override void Write(Utf8JsonWriter writer, StorageAreaId value, JsonSerializerOptions options)
    {
        writer.WriteStringValue(value.AsGuid().ToString());
    }
}
