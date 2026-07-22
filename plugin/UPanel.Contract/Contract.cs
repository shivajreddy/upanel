namespace UPanel.Contract;

/// <summary>Root of the neutral contract exported by the uPanel UI (schemaVersion 0.2.0).</summary>
public sealed class PanelContract
{
    public string SchemaVersion { get; set; } = "";
    public PanelDto Panel { get; set; } = new();
    public List<EquipmentDto> Equipment { get; set; } = new();
}

/// <summary>The panel enclosure. All dimensions are in inches.</summary>
public sealed class PanelDto
{
    public string TemplateId { get; set; } = "";
    public string Name { get; set; } = "";
    public string Subtitle { get; set; } = "";
    public double WidthIn { get; set; }
    public double HeightIn { get; set; }
    public double MarginTopIn { get; set; }
    public double MarginBottomIn { get; set; }
    public int TotalRU { get; set; }
}

/// <summary>A placed equipment instance. Vertical span = TopRU..TopRU+Ru; horizontal span = XFrac..XFrac+WFrac.</summary>
public sealed class EquipmentDto
{
    public string InstanceId { get; set; } = "";
    public string Type { get; set; } = "";
    public string Category { get; set; } = "";
    public string Tag { get; set; } = "";
    public string? Desig { get; set; }
    public string? Nameplate { get; set; }
    public int TopRU { get; set; }
    public int Ru { get; set; }
    public double HeightIn { get; set; }
    public double XFrac { get; set; }
    public double WFrac { get; set; }
    public List<TerminalDto> Terminals { get; set; } = new();
    public List<DataField> Data { get; set; } = new();
}

public sealed class TerminalDto
{
    public string Id { get; set; } = "";
    public string? Fn { get; set; }
}

public sealed class DataField
{
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
}
