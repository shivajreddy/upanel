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

/// <summary>Everything to draw, already positioned in world coordinates.</summary>
public sealed class Scene
{
    public List<SceneRect> Rects { get; } = new();
    public List<SceneText> Texts { get; } = new();
}

/// <summary>
/// Pure geometry: converts the neutral contract into a drawable scene of the four
/// panel views laid out side by side. No AutoCAD dependency, so the same math is
/// verified by the CLI and consumed by the plugin.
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
            foreach (var e in contract.Equipment)
            {
                var x = xOff + InsetIn + e.XFrac * innerW;
                var w = e.WFrac * innerW;
                var yTop = p.HeightIn - (p.MarginTopIn + e.TopRU * RuIn);
                var h = e.Ru * RuIn;
                var yBottom = yTop - h;

                scene.Rects.Add(new SceneRect(x, yBottom, w, h, LayerComponent, e.InstanceId));

                var label = string.IsNullOrEmpty(e.Desig) ? e.Tag : e.Desig!;
                scene.Texts.Add(new SceneText(x + 0.15, yTop - 0.7, LabelTextIn, label, LayerText));
            }
        }

        return scene;
    }

    /// <summary>Front-view rectangle for a single item (used by the CLI harness to show per-item math).</summary>
    public static SceneRect FrontRect(PanelDto p, EquipmentDto e)
    {
        var innerW = p.WidthIn - 2 * InsetIn;
        var x = InsetIn + e.XFrac * innerW;
        var w = e.WFrac * innerW;
        var yTop = p.HeightIn - (p.MarginTopIn + e.TopRU * RuIn);
        var h = e.Ru * RuIn;
        return new SceneRect(x, yTop - h, w, h, LayerComponent, e.InstanceId);
    }
}
