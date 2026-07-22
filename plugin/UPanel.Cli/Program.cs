using UPanel.Contract;
using Layout = UPanel.Contract.SceneLayout;

var path = args.Length > 0 ? args[0] : Path.Combine("contract", "panel.contract.json");

if (!File.Exists(path))
{
    Console.Error.WriteLine($"Contract not found: {path}");
    Console.Error.WriteLine("Usage: upanel-cli <path-to-contract.json>");
    return 1;
}

var contract = ContractLoader.Load(path);
var p = contract.Panel;

Console.WriteLine($"schemaVersion : {contract.SchemaVersion}");
Console.WriteLine($"panel         : {p.Name}  ({p.Subtitle})");
Console.WriteLine($"enclosure     : {p.WidthIn}\"W x {p.HeightIn}\"H, {p.TotalRU}RU  (1RU = {Layout.RuIn}\")");
Console.WriteLine($"margins        : top {p.MarginTopIn}\", bottom {p.MarginBottomIn}\"");
Console.WriteLine($"equipment      : {contract.Equipment.Count} items");
Console.WriteLine();

// RU coverage / overlap sanity (helps catch a malformed contract early).
var covered = 0;
var occupied = new HashSet<(int ru, int col)>();
foreach (var e in contract.Equipment)
{
    var col = (int)Math.Round(e.XFrac * 100);
    for (var r = e.TopRU; r < e.TopRU + e.Ru; r++)
        if (occupied.Add((r, col)))
            covered++;
}

Console.WriteLine("understood items (front-view CAD rect, world inches, Y up):");
Console.WriteLine($"  {"tag",-16}{"type",-12}{"desig",-6}{"NP",-6}{"RU",-8}{"h\"",-7}{"x,y",-16}{"w x h"}");
Console.WriteLine(new string('-', 92));
foreach (var e in contract.Equipment.OrderBy(e => e.TopRU).ThenBy(e => e.XFrac))
{
    var r = Layout.FrontRect(p, e);
    Console.WriteLine(
        $"  {e.Tag,-16}{e.Type,-12}{e.Desig ?? "",-6}{e.Nameplate ?? "",-6}" +
        $"{$"{e.TopRU}+{e.Ru}",-8}{e.Ru * Layout.RuIn,-7:0.00}" +
        $"{$"{r.X:0.0},{r.Y:0.0}",-16}{r.W:0.0} x {r.H:0.0}");
}

var scene = Layout.Build(contract);
Console.WriteLine();
Console.WriteLine($"scene         : {scene.Rects.Count} rects, {scene.Texts.Count} texts across 4 views");
Console.WriteLine($"               (front+rear draw components; inside-left/right are outlines for now)");
return 0;
