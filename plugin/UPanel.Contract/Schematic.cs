namespace UPanel.Contract;

/// <summary>One phase of a CT circuit bound to a real relay terminal.</summary>
public readonly record struct CtPhase(string SourceLabel, string Term, string Fn, string? WireNo);

/// <summary>Parameters to stamp a 3-phase CT circuit for a specific relay.</summary>
public sealed record CtBinding(string RelayTag, string RelayModel, string TestSwitchTag, IReadOnlyList<CtPhase> Phases);

/// <summary>
/// Typical-circuit templates: parameterized schematic patterns - the way substation
/// P&amp;C schematics are actually produced. A template stamps standard symbology
/// (source -> test switch -> winding -> shorting switch) bound to real devices and
/// terminals pulled from the connectivity graph, rather than auto-routing a netlist.
/// </summary>
public static class TypicalCircuits
{
    public const string LayerWire = "UPANEL-SCHEM";
    public const string LayerBoundary = "UPANEL-SCHEM-BND";
    public const string LayerText = "UPANEL-TEXT";

    private const double PhaseDy = 2.0; // vertical spacing between phases
    private const double TermR = 0.08;
    private const double WindR = 0.4;

    /// <summary>3-phase CT current circuit (mirrors the "CURRENT" block of the AC schematic).</summary>
    public static void CtCurrent3Phase(Scene s, double x0, double y0, CtBinding b)
    {
        double xSrc = x0, xWire = x0 + 1.2, xTs1 = x0 + 3.5, xZ = x0 + 6.0;
        double xWind = x0 + 7.6, xZr = x0 + 9.2, xTs2 = x0 + 11.0, xEnd = x0 + 13.0;

        int n = b.Phases.Count;
        double yBottom = y0 - (n - 1) * PhaseDy;

        // relay boundary + identity (encloses windings and the shorting switch)
        s.Rects.Add(new SceneRect(xZ - 0.7, yBottom - 0.9, (xTs2 + 0.7) - (xZ - 0.7), (y0 + 0.9) - (yBottom - 0.9), LayerBoundary, null));
        s.Texts.Add(new SceneText(xWind - 1.0, y0 + 1.5, 0.55, b.RelayTag, LayerText));
        s.Texts.Add(new SceneText(xWind - 1.0, y0 + 0.95, 0.4, b.RelayModel, LayerText));
        s.Texts.Add(new SceneText(xTs1 - 0.6, y0 + 0.95, 0.35, b.TestSwitchTag, LayerText));
        s.Texts.Add(new SceneText(xWind - 0.6, y0 + 0.4, 0.32, "CURRENT", LayerText));

        for (int i = 0; i < n; i++)
        {
            var ph = b.Phases[i];
            double y = y0 - i * PhaseDy;

            s.Texts.Add(new SceneText(xSrc, y + 0.12, 0.4, ph.SourceLabel, LayerText));
            Wire(s, xWire, y, xTs1 - 0.4, y);
            if (ph.WireNo is not null)
                s.Texts.Add(new SceneText(xWire + 0.1, y + 0.15, 0.28, ph.WireNo, LayerText));

            KnifeSwitch(s, xTs1, y);
            Wire(s, xTs1 + 0.4, y, xZ - TermR, y);

            Terminal(s, xZ, y, ph.Term);
            Wire(s, xZ + TermR, y, xWind - WindR, y);
            s.Circles.Add(new SceneCircle(xWind, y, WindR, LayerWire));
            s.Texts.Add(new SceneText(xWind + WindR + 0.15, y + 0.1, 0.32, ph.Fn, LayerText));
            Wire(s, xWind + WindR, y, xZr - TermR, y);
            Terminal(s, xZr, y, null);

            Wire(s, xZr + TermR, y, xTs2 - 0.4, y);
            KnifeSwitch(s, xTs2, y);
            Wire(s, xTs2 + 0.4, y, xEnd, y);
        }
    }

    private static void Wire(Scene s, double x1, double y1, double x2, double y2) =>
        s.Lines.Add(new SceneLine(new[] { new P2(x1, y1), new P2(x2, y2) }, LayerWire));

    private static void Terminal(Scene s, double x, double y, string? label)
    {
        s.Circles.Add(new SceneCircle(x, y, TermR, LayerWire));
        if (label is not null)
            s.Texts.Add(new SceneText(x - 0.2, y - 0.5, 0.28, label, LayerText));
    }

    private static void KnifeSwitch(Scene s, double x, double y)
    {
        s.Circles.Add(new SceneCircle(x - 0.4, y, 0.05, LayerWire));
        s.Circles.Add(new SceneCircle(x + 0.4, y, 0.05, LayerWire));
        s.Lines.Add(new SceneLine(new[] { new P2(x - 0.4, y), new P2(x + 0.25, y + 0.4) }, LayerWire));
    }
}

/// <summary>Builds a schematic scene by instantiating typical circuits from the graph.</summary>
public static class SchematicLayout
{
    // Schematic sheet origin (placed to the right of the elevations).
    private const double OriginX = 170;
    private const double OriginY = 80;

    public static Scene Build(PanelContract contract, out string? boundRelay)
    {
        var scene = new Scene();
        boundRelay = null;

        // First relay exposing 3-phase CT (W) inputs -> stamp a CT current circuit.
        foreach (var d in contract.Devices)
        {
            if (d.Category != "Relay")
                continue;
            var ct = d.Terminals.Where(t => t.Fn is "IAW" or "IBW" or "ICW").ToList();
            if (ct.Count < 3)
                continue;

            var phases = ct
                .OrderBy(t => t.Fn)
                .Select(t => new CtPhase(
                    SourceLabel: t.Fn is "IAW" ? "CTA" : t.Fn is "IBW" ? "CTB" : "CTC",
                    Term: t.Id,
                    Fn: t.Fn!,
                    WireNo: WireOnTerminal(contract, d.InstanceId, t.Id)))
                .ToList();

            var ts = contract.Devices.FirstOrDefault(x => x.Category == "Terminal Block")?.Tag ?? "TS";
            TypicalCircuits.CtCurrent3Phase(scene, OriginX, OriginY, new CtBinding(d.Tag, d.Type, ts, phases));
            boundRelay = d.Tag;
            break;
        }

        return scene;
    }

    private static string? WireOnTerminal(PanelContract c, string instanceId, string termId)
    {
        var w = c.Conductors.FirstOrDefault(x =>
            (x.From.InstanceId == instanceId && x.From.TerminalId == termId) ||
            (x.To.InstanceId == instanceId && x.To.TerminalId == termId));
        return w?.Id;
    }
}
