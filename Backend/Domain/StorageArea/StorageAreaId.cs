namespace Domain.StorageArea;

using Domain.Shared;
using System.Text.Json;
using System.Text.Json.Serialization;

[JsonConverter(typeof(StorageAreaIdJsonConverter))]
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
    
    public Guid AsGuid()
    {
        return (Guid)ObjValue;
    }

    public static StorageAreaId NewId() => new(Guid.NewGuid());
}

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
