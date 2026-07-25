namespace UPanel.Contract;

/// <summary>A tabular deliverable (BOM, nameplate schedule, from-to list...) as pure data.</summary>
public sealed record Schedule(string Title, IReadOnlyList<string> Headers, IReadOnlyList<IReadOnlyList<string>> Rows);

/// <summary>
/// Derives the schedule sheets from the model. Every schedule is just a projection
/// of the device list + connectivity graph - no separate authoring.
/// </summary>
public static class Schedules
{
    public static List<Schedule> BuildAll(PanelContract c) => new() { Bom(c), Nameplates(c), FromTo(c), Cables(c) };

    /// <summary>Bill of material: devices rolled up by catalog type.</summary>
    public static Schedule Bom(PanelContract c)
    {
        var rows = c.Devices
            .GroupBy(d => d.Type)
            .OrderBy(g => g.First().Category).ThenBy(g => g.Key)
            .Select((g, i) => (IReadOnlyList<string>)new[]
            {
                (i + 1).ToString(),
                g.Count().ToString(),
                g.Key,
                g.First().Category,
            })
            .ToList();
        return new Schedule("BILL OF MATERIAL", new[] { "ITEM", "QTY", "CATALOG", "CATEGORY" }, rows);
    }

    /// <summary>Nameplate engraving schedule: devices carrying a nameplate.</summary>
    public static Schedule Nameplates(PanelContract c)
    {
        var rows = c.Devices
            .Where(d => !string.IsNullOrEmpty(d.Nameplate))
            .OrderBy(d => NpNumber(d.Nameplate!))
            .Select(d => (IReadOnlyList<string>)new[]
            {
                d.Nameplate!,
                d.Tag,
                d.Type,
                d.Desig ?? "",
            })
            .ToList();
        return new Schedule("NAMEPLATE SCHEDULE", new[] { "NP", "ENGRAVING", "DEVICE", "DESIG" }, rows);
    }

    /// <summary>Wiring (from-to) list: one row per conductor.</summary>
    public static Schedule FromTo(PanelContract c)
    {
        var tag = c.Devices.ToDictionary(d => d.InstanceId, d => d.Tag);
        string Ep(EndpointDto e) => $"{tag.GetValueOrDefault(e.InstanceId, e.InstanceId)}-{e.TerminalId}";
        var rows = c.Conductors
            .Select(w => (IReadOnlyList<string>)new[]
            {
                w.Id,
                Ep(w.From),
                Ep(w.To),
                w.Gauge ?? "",
                w.Color ?? "",
                w.Circuit ?? "",
            })
            .ToList();
        return new Schedule("WIRING (FROM-TO) LIST", new[] { "WIRE", "FROM", "TO", "GAUGE", "COLOR", "CIRCUIT" }, rows);
    }

    /// <summary>Inter-panel cable schedule.</summary>
    public static Schedule Cables(PanelContract c)
    {
        var rows = c.Cables
            .Select(cb => (IReadOnlyList<string>)new[]
            {
                cb.Id,
                cb.From,
                cb.To,
                $"{cb.Cores}/C",
                cb.Gauge,
                cb.DestDrawing ?? "",
            })
            .ToList();
        return new Schedule("CABLE SCHEDULE", new[] { "CABLE", "FROM", "TO", "CORES", "GAUGE", "DWG" }, rows);
    }

    private static int NpNumber(string np)
    {
        var digits = new string(np.Where(char.IsDigit).ToArray());
        return int.TryParse(digits, out var n) ? n : int.MaxValue;
    }
}
