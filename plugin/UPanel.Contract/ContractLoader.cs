using System.Text.Json;

namespace UPanel.Contract;

public static class ContractLoader
{
    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNameCaseInsensitive = true,
    };

    public static PanelContract Load(string path)
    {
        if (!File.Exists(path))
            throw new FileNotFoundException($"Contract file not found: {path}");
        var json = File.ReadAllText(path);
        return Parse(json);
    }

    public static PanelContract Parse(string json)
    {
        var contract = JsonSerializer.Deserialize<PanelContract>(json, Options)
            ?? throw new InvalidDataException("Contract deserialized to null.");
        if (contract.Panel is null)
            throw new InvalidDataException("Contract has no panel.");
        return contract;
    }
}
