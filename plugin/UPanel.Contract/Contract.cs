namespace UPanel.Contract;

/// <summary>Root of the neutral contract exported by the uPanel UI (schemaVersion 0.3.0).</summary>
public sealed class PanelContract
{
    public string SchemaVersion { get; set; } = "";
    public PanelDto Panel { get; set; } = new();
    public List<DeviceDto> Devices { get; set; } = new();
    public List<ConductorDto> Conductors { get; set; } = new();
    public List<CableDto> Cables { get; set; } = new();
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

/// <summary>
/// A device instance. Rack-mounted devices carry placement (TopRU/Ru/XFrac/WFrac);
/// inline devices (fuses, terminal blocks, CT/PT blocks) leave placement null and
/// live only in the connectivity graph.
/// </summary>
public sealed class DeviceDto
{
    public string InstanceId { get; set; } = "";
    public string Type { get; set; } = "";
    public string Category { get; set; } = "";
    public string Tag { get; set; } = "";
    public string? Desig { get; set; }
    public string? Nameplate { get; set; }
    public int? TopRU { get; set; }
    public int? Ru { get; set; }
    public double? HeightIn { get; set; }
    public double? XFrac { get; set; }
    public double? WFrac { get; set; }
    public List<TerminalDto> Terminals { get; set; } = new();
    public List<DataField> Data { get; set; } = new();
}

/// <summary>A physical wire between two device terminals.</summary>
public sealed class ConductorDto
{
    public string Id { get; set; } = "";
    public EndpointDto From { get; set; } = new();
    public EndpointDto To { get; set; } = new();
    public string? Gauge { get; set; }
    public string? Color { get; set; }
    public string? Circuit { get; set; }
}

public sealed class EndpointDto
{
    public string InstanceId { get; set; } = "";
    public string TerminalId { get; set; } = "";
}

/// <summary>An inter-panel cable (feeds the cable schedule).</summary>
public sealed class CableDto
{
    public string Id { get; set; } = "";
    public string From { get; set; } = "";
    public string To { get; set; } = "";
    public int Cores { get; set; }
    public string Gauge { get; set; } = "";
    public string? DestDrawing { get; set; }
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
