namespace UPanel.Contract;

/// <summary>
/// Terminal-block diagram: each terminal block drawn as a vertical strip of points,
/// with the device/terminal landing on each point derived from the conductor graph.
/// </summary>
public static class TerminalBlockLayout
{
    private const string LayerWire = "UPANEL-SCHEM";
    private const string LayerText = "UPANEL-TEXT";
    private const double OriginX = 170, OriginY = 55;
    private const double StripW = 6.0, RowH = 0.6, Gap = 2.0;

    public static Scene Build(PanelContract contract, out int stripCount)
    {
        var scene = new Scene();
        stripCount = 0;
        var tagOf = contract.Devices.ToDictionary(d => d.InstanceId, d => d.Tag);

        double x = OriginX;
        foreach (var tb in contract.Devices.Where(d => d.Category == "Terminal Block"))
        {
            DrawStrip(scene, contract, tb, tagOf, x);
            x += StripW + Gap;
            stripCount++;
        }
        return scene;
    }

    private static void DrawStrip(Scene s, PanelContract c, DeviceDto tb, Dictionary<string, string> tagOf, double x)
    {
        int rows = tb.Terminals.Count;
        double h = (rows + 1) * RowH;

        s.Rects.Add(new SceneRect(x, OriginY - h, StripW, h, LayerWire, null));
        s.Texts.Add(new SceneText(x + 0.2, OriginY - RowH + 0.15, 0.35, tb.Tag, LayerText));
        s.Lines.Add(new SceneLine(new[] { new P2(x, OriginY - RowH), new P2(x + StripW, OriginY - RowH) }, LayerWire));

        for (int i = 0; i < rows; i++)
        {
            double y = OriginY - (i + 2) * RowH;
            var term = tb.Terminals[i];
            s.Texts.Add(new SceneText(x + 0.2, y + 0.15, 0.28, term.Id, LayerText));
            s.Texts.Add(new SceneText(x + 1.2, y + 0.15, 0.26, ConnectedRefs(c, tb.InstanceId, term.Id, tagOf), LayerText));
            s.Lines.Add(new SceneLine(new[] { new P2(x, y), new P2(x + StripW, y) }, LayerWire));
        }
    }

    private static string ConnectedRefs(PanelContract c, string tbId, string termId, Dictionary<string, string> tagOf)
    {
        var refs = c.Conductors
            .Where(w => (w.From.InstanceId == tbId && w.From.TerminalId == termId) ||
                        (w.To.InstanceId == tbId && w.To.TerminalId == termId))
            .Select(w =>
            {
                var other = w.From.InstanceId == tbId && w.From.TerminalId == termId ? w.To : w.From;
                return $"{tagOf.GetValueOrDefault(other.InstanceId, other.InstanceId)}-{other.TerminalId}";
            });
        return string.Join(", ", refs);
    }
}
