namespace UPanel.Contract;

public readonly record struct CtPhase(string SourceLabel, string Term, string Fn, string? WireNo);
public sealed record CtBinding(string RelayTag, string RelayModel, string TestSwitchTag, IReadOnlyList<CtPhase> Phases);
public sealed record PtBinding(string RelayTag, string TestSwitchTag, string FuseTag, IReadOnlyList<CtPhase> Phases);
public sealed record DcBinding(string RelayTag, string ControlSwitchTag, string CoilLabel, string AuxLabel);

/// <summary>
/// Typical-circuit templates: parameterized schematic patterns bound to real
/// devices/terminals from the connectivity graph. Symbols are intentionally
/// simplified - the priority is the full drawing set working end to end.
/// </summary>
public static class TypicalCircuits
{
    public const string LayerWire = "UPANEL-SCHEM";
    public const string LayerBoundary = "UPANEL-SCHEM-BND";
    public const string LayerText = "UPANEL-TEXT";

    private const double PhaseDy = 2.0;
    private const double TermR = 0.08;
    private const double WindR = 0.4;

    /// <summary>3-phase CT current circuit: source -> test switch -> winding -> shorting switch.</summary>
    public static void CtCurrent3Phase(Scene s, double x0, double y0, CtBinding b)
    {
        double xSrc = x0, xWire = x0 + 1.2, xTs1 = x0 + 3.5, xZ = x0 + 6.0;
        double xWind = x0 + 7.6, xZr = x0 + 9.2, xTs2 = x0 + 11.0, xEnd = x0 + 13.0;
        int n = b.Phases.Count;
        double yBottom = y0 - (n - 1) * PhaseDy;

        Boundary(s, xZ - 0.7, yBottom - 0.9, xTs2 + 0.7, y0 + 0.9);
        Header(s, xWind - 1.0, y0, b.RelayTag, b.RelayModel, "CURRENT");
        Text(s, xTs1 - 0.6, y0 + 0.95, 0.35, b.TestSwitchTag);

        for (int i = 0; i < n; i++)
        {
            var ph = b.Phases[i];
            double y = y0 - i * PhaseDy;
            Text(s, xSrc, y + 0.12, 0.4, ph.SourceLabel);
            Wire(s, xWire, y, xTs1 - 0.4, y);
            WireNo(s, xWire, y, ph.WireNo);
            KnifeSwitch(s, xTs1, y);
            Wire(s, xTs1 + 0.4, y, xZ - TermR, y);
            Terminal(s, xZ, y, ph.Term);
            Winding(s, xZ, xWind, xZr, y, ph.Fn);
            Terminal(s, xZr, y, null);
            Wire(s, xZr + TermR, y, xTs2 - 0.4, y);
            KnifeSwitch(s, xTs2, y);
            Wire(s, xTs2 + 0.4, y, xEnd, y);
        }
    }

    /// <summary>3-phase PT potential circuit: source -> fuse -> test switch -> winding.</summary>
    public static void PtPotential3Phase(Scene s, double x0, double y0, PtBinding b)
    {
        double xSrc = x0, xWire = x0 + 1.2, xFuse = x0 + 2.8, xTs1 = x0 + 5.0, xZ = x0 + 7.0;
        double xWind = x0 + 8.6, xZr = x0 + 10.2, xEnd = x0 + 12.0;
        int n = b.Phases.Count;
        double yBottom = y0 - (n - 1) * PhaseDy;

        Boundary(s, xZ - 0.7, yBottom - 0.9, xWind + 1.2, y0 + 0.9);
        Header(s, xWind - 1.0, y0, b.RelayTag, "", "POTENTIAL");
        Text(s, xFuse - 0.4, y0 + 0.95, 0.3, b.FuseTag);
        Text(s, xTs1 - 0.5, y0 + 0.95, 0.3, b.TestSwitchTag);

        for (int i = 0; i < n; i++)
        {
            var ph = b.Phases[i];
            double y = y0 - i * PhaseDy;
            Text(s, xSrc, y + 0.12, 0.4, ph.SourceLabel);
            Wire(s, xWire, y, xFuse - 0.35, y);
            WireNo(s, xWire, y, ph.WireNo);
            Fuse(s, xFuse, y);
            Wire(s, xFuse + 0.35, y, xTs1 - 0.4, y);
            KnifeSwitch(s, xTs1, y);
            Wire(s, xTs1 + 0.4, y, xZ - TermR, y);
            Terminal(s, xZ, y, ph.Term);
            Winding(s, xZ, xWind, xZr, y, ph.Fn);
            Terminal(s, xZr, y, null);
            Wire(s, xZr + TermR, y, xEnd, y);
        }
    }

    /// <summary>A DC trip rung: +DC -> control-switch contact -> 52a aux -> trip coil -> -DC.</summary>
    public static void DcTripClose(Scene s, double x0, double y0, DcBinding b)
    {
        double xPos = x0, xCs = x0 + 2.5, xAux = x0 + 5.0, xCoil = x0 + 7.5, xNeg = x0 + 9.5;
        double y = y0;

        Header(s, x0 + 2.0, y0 + 1.2, b.RelayTag, "", "DC TRIP");
        Text(s, xPos - 0.2, y + 0.4, 0.35, "+DC");
        Terminal(s, xPos, y, null);
        Wire(s, xPos + TermR, y, xCs - 0.4, y);
        Contact(s, xCs, y, b.ControlSwitchTag);
        Wire(s, xCs + 0.4, y, xAux - 0.4, y);
        Contact(s, xAux, y, b.AuxLabel);
        Wire(s, xAux + 0.4, y, xCoil - WindR, y);
        s.Circles.Add(new SceneCircle(xCoil, y, WindR, LayerWire));
        Text(s, xCoil - 0.25, y - 0.12, 0.32, b.CoilLabel);
        Wire(s, xCoil + WindR, y, xNeg - TermR, y);
        Terminal(s, xNeg, y, null);
        Text(s, xNeg - 0.2, y + 0.4, 0.35, "-DC");
    }

    // ---- primitives ------------------------------------------------------

    private static void Wire(Scene s, double x1, double y1, double x2, double y2) =>
        s.Lines.Add(new SceneLine(new[] { new P2(x1, y1), new P2(x2, y2) }, LayerWire));

    private static void Text(Scene s, double x, double y, double h, string v) =>
        s.Texts.Add(new SceneText(x, y, h, v, LayerText));

    private static void WireNo(Scene s, double x, double y, string? no)
    {
        if (no is not null) s.Texts.Add(new SceneText(x + 0.1, y + 0.15, 0.28, no, LayerText));
    }

    private static void Terminal(Scene s, double x, double y, string? label)
    {
        s.Circles.Add(new SceneCircle(x, y, TermR, LayerWire));
        if (label is not null) s.Texts.Add(new SceneText(x - 0.2, y - 0.5, 0.28, label, LayerText));
    }

    private static void Winding(Scene s, double xZ, double xWind, double xZr, double y, string fn)
    {
        Wire(s, xZ + TermR, y, xWind - WindR, y);
        s.Circles.Add(new SceneCircle(xWind, y, WindR, LayerWire));
        s.Texts.Add(new SceneText(xWind + WindR + 0.15, y + 0.1, 0.32, fn, LayerText));
        Wire(s, xWind + WindR, y, xZr - TermR, y);
    }

    private static void KnifeSwitch(Scene s, double x, double y)
    {
        s.Circles.Add(new SceneCircle(x - 0.4, y, 0.05, LayerWire));
        s.Circles.Add(new SceneCircle(x + 0.4, y, 0.05, LayerWire));
        s.Lines.Add(new SceneLine(new[] { new P2(x - 0.4, y), new P2(x + 0.25, y + 0.4) }, LayerWire));
    }

    private static void Contact(Scene s, double x, double y, string label)
    {
        s.Circles.Add(new SceneCircle(x - 0.4, y, 0.05, LayerWire));
        s.Circles.Add(new SceneCircle(x + 0.4, y, 0.05, LayerWire));
        s.Lines.Add(new SceneLine(new[] { new P2(x - 0.4, y), new P2(x + 0.2, y + 0.3) }, LayerWire));
        s.Texts.Add(new SceneText(x - 0.4, y + 0.35, 0.28, label, LayerText));
    }

    private static void Fuse(Scene s, double x, double y)
    {
        s.Rects.Add(new SceneRect(x - 0.35, y - 0.18, 0.7, 0.36, LayerWire, null));
        s.Texts.Add(new SceneText(x - 0.2, y + 0.25, 0.24, "5A", LayerText));
    }

    private static void Boundary(Scene s, double x1, double y1, double x2, double y2) =>
        s.Rects.Add(new SceneRect(x1, y1, x2 - x1, y2 - y1, LayerBoundary, null));

    private static void Header(Scene s, double x, double y0, string tag, string model, string label)
    {
        s.Texts.Add(new SceneText(x, y0 + 1.5, 0.5, tag, LayerText));
        if (!string.IsNullOrEmpty(model)) s.Texts.Add(new SceneText(x, y0 + 0.95, 0.35, model, LayerText));
        s.Texts.Add(new SceneText(x + 0.4, y0 + 0.4, 0.3, label, LayerText));
    }
}

/// <summary>Builds a schematic scene by instantiating typical circuits from the graph.</summary>
public static class SchematicLayout
{
    public static Scene Build(PanelContract contract, out string? boundRelay)
    {
        var scene = new Scene();
        boundRelay = null;

        var ts = contract.Devices.FirstOrDefault(x => x.Category == "Terminal Block")?.Tag ?? "TS";
        var fuse = contract.Devices.FirstOrDefault(x => x.Category == "Fuse")?.Tag ?? "FU";
        var cs = contract.Devices.FirstOrDefault(x => x.Category == "Control Switch")?.Tag ?? "CS";

        foreach (var d in contract.Devices)
        {
            if (d.Category != "Relay") continue;

            var ct = CtPhases(contract, d, new[] { "IAW", "IBW", "ICW" });
            if (ct.Count < 3) continue; // this relay is our main CT relay

            TypicalCircuits.CtCurrent3Phase(scene, 170, 80, new CtBinding(d.Tag, d.Type, ts, ct));

            var pt = CtPhases(contract, d, new[] { "VA", "VB", "VC", "VAY", "VBY", "VCY" });
            if (pt.Count >= 3)
                TypicalCircuits.PtPotential3Phase(scene, 170, 71, new PtBinding(d.Tag, ts, fuse, pt.Take(3).ToList()));

            var trip = d.Terminals.FirstOrDefault(t => t.Fn is "TRIP" || t.Id is "OUT101");
            if (trip is not null)
                TypicalCircuits.DcTripClose(scene, 187, 80, new DcBinding(d.Tag, cs, "TC", "52a"));

            boundRelay = d.Tag;
            break;
        }

        return scene;
    }

    private static List<CtPhase> CtPhases(PanelContract c, DeviceDto d, string[] fns)
    {
        return d.Terminals
            .Where(t => t.Fn is not null && fns.Contains(t.Fn))
            .OrderBy(t => t.Fn)
            .Select(t => new CtPhase(SourceLabel(t.Fn!), t.Id, t.Fn!, WireOnTerminal(c, d.InstanceId, t.Id)))
            .ToList();
    }

    private static string SourceLabel(string fn) => fn.StartsWith("I")
        ? "CT" + fn[1]
        : "X2" + (fn.Length > 1 ? fn[1].ToString() : "");

    private static string? WireOnTerminal(PanelContract c, string instanceId, string termId)
    {
        var w = c.Conductors.FirstOrDefault(x =>
            (x.From.InstanceId == instanceId && x.From.TerminalId == termId) ||
            (x.To.InstanceId == instanceId && x.To.TerminalId == termId));
        return w?.Id;
    }
}
