namespace UPanel.Contract;

public enum ViewKind
{
    Front,
    Rear,
    InsideLeft,
    InsideRight,
}

/// <summary>An axis-aligned rectangle in world inches. Y is up (CAD convention).</summary>
public readonly record struct SceneRect(double X, double Y, double W, double H, string Layer, string? InstanceId);

/// <summary>Left-justified text, position = lower-left, in world inches.</summary>
public readonly record struct SceneText(double X, double Y, double Height, string Value, string Layer);

/// <summary>A point in world inches.</summary>
public readonly record struct P2(double X, double Y);

/// <summary>An open polyline (wires, symbol strokes).</summary>
public sealed record SceneLine(IReadOnlyList<P2> Points, string Layer);

/// <summary>A circle (terminal nodes, CT/PT windings).</summary>
public readonly record struct SceneCircle(double X, double Y, double R, string Layer);

/// <summary>Everything to draw, already positioned in world coordinates.</summary>
public sealed class Scene
{
    public List<SceneRect> Rects { get; } = new();
    public List<SceneText> Texts { get; } = new();
    public List<SceneLine> Lines { get; } = new();
    public List<SceneCircle> Circles { get; } = new();
}

/// <summary>
/// Pure geometry: converts the neutral contract into a drawable scene of the four
/// panel views. Only rack-placed devices are drawn in the elevations; inline
/// devices (fuses / terminal blocks) live in the connectivity graph and surface
/// in the schematic / from-to views (later stages).
/// </summary>
public static class SceneLayout
{
    public const double RuIn = 1.75; // one rack unit
    public const double InsetIn = 0.75; // rack inner inset (each side)
    public const double GapIn = 12.0; // gap between views
    public const double TitleTextIn = 1.2;
    public const double LabelTextIn = 0.5;

    public const string LayerPanel = "UPANEL-PANEL";
    public const string LayerComponent = "UPANEL-COMP";
    public const string LayerText = "UPANEL-TEXT";

    private static readonly (ViewKind Kind, string Title, bool Components)[] Views =
    {
        (ViewKind.Front, "FRONT ELEVATION", true),
        (ViewKind.Rear, "REAR VIEW", true),
        (ViewKind.InsideLeft, "INSIDE LEFT", false),
        (ViewKind.InsideRight, "INSIDE RIGHT", false),
    };

    /// <summary>True when a device carries rack placement (relays, meters, test switches...).</summary>
    public static bool IsPlaced(DeviceDto d) =>
        d.TopRU is not null && d.Ru is not null && d.XFrac is not null && d.WFrac is not null;

    public static Scene Build(PanelContract contract)
    {
        var scene = new Scene();
        var p = contract.Panel;
        var step = p.WidthIn + GapIn;

        for (var i = 0; i < Views.Length; i++)
        {
            var view = Views[i];
            var xOff = i * step;

            // Panel enclosure outline.
            scene.Rects.Add(new SceneRect(xOff, 0, p.WidthIn, p.HeightIn, LayerPanel, null));
            // View caption below the panel.
            scene.Texts.Add(new SceneText(xOff, -2.5, TitleTextIn, view.Title, LayerText));

            if (!view.Components)
                continue;

            var innerW = p.WidthIn - 2 * InsetIn;
            foreach (var d in contract.Devices)
            {
                if (!IsPlaced(d))
                    continue; // inline device - not in the elevation

                var x = xOff + InsetIn + d.XFrac!.Value * innerW;
                var w = d.WFrac!.Value * innerW;
                var yTop = p.HeightIn - (p.MarginTopIn + d.TopRU!.Value * RuIn);
                var h = d.Ru!.Value * RuIn;
                var yBottom = yTop - h;

                scene.Rects.Add(new SceneRect(x, yBottom, w, h, LayerComponent, d.InstanceId));

                var label = string.IsNullOrEmpty(d.Desig) ? d.Tag : d.Desig!;
                scene.Texts.Add(new SceneText(x + 0.15, yTop - 0.7, LabelTextIn, label, LayerText));
            }
        }

        return scene;
    }

    /// <summary>Front-view rectangle for a single placed device (CLI harness).</summary>
    public static SceneRect FrontRect(PanelDto p, DeviceDto d)
    {
        var innerW = p.WidthIn - 2 * InsetIn;
        var x = InsetIn + d.XFrac!.Value * innerW;
        var w = d.WFrac!.Value * innerW;
        var yTop = p.HeightIn - (p.MarginTopIn + d.TopRU!.Value * RuIn);
        var h = d.Ru!.Value * RuIn;
        return new SceneRect(x, yTop - h, w, h, LayerComponent, d.InstanceId);
    }
}
