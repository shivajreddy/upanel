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
var tagOf = contract.Devices.ToDictionary(d => d.InstanceId, d => d.Tag);

Console.WriteLine($"schemaVersion : {contract.SchemaVersion}");
Console.WriteLine($"panel         : {p.Name}  ({p.Subtitle})");
Console.WriteLine($"enclosure     : {p.WidthIn}\"W x {p.HeightIn}\"H, {p.TotalRU}RU  (1RU = {Layout.RuIn}\")");
Console.WriteLine(
    $"devices       : {contract.Devices.Count}  " +
    $"({contract.Devices.Count(Layout.IsPlaced)} rack-placed, {contract.Devices.Count(d => !Layout.IsPlaced(d))} inline)");
Console.WriteLine($"conductors    : {contract.Conductors.Count}");
Console.WriteLine();

Console.WriteLine("rack-placed devices (front-view CAD rect, world inches, Y up):");
Console.WriteLine($"  {"tag",-16}{"type",-12}{"desig",-6}{"RU",-8}{"x,y",-15}{"w x h"}");
Console.WriteLine(new string('-', 74));
foreach (var d in contract.Devices.Where(Layout.IsPlaced).OrderBy(d => d.TopRU).ThenBy(d => d.XFrac))
{
    var r = Layout.FrontRect(p, d);
    Console.WriteLine(
        $"  {d.Tag,-16}{d.Type,-12}{d.Desig ?? "",-6}{$"{d.TopRU}+{d.Ru}",-8}" +
        $"{$"{r.X:0.0},{r.Y:0.0}",-15}{r.W:0.0} x {r.H:0.0}");
}

Console.WriteLine();
Console.WriteLine("inline devices (connectivity only):");
foreach (var d in contract.Devices.Where(d => !Layout.IsPlaced(d)))
    Console.WriteLine($"  {d.Tag,-16}{d.Type,-18}{d.Terminals.Count} terminals");

Console.WriteLine();
Console.WriteLine("from-to (conductors):");
foreach (var c in contract.Conductors)
{
    var from = $"{tagOf.GetValueOrDefault(c.From.InstanceId, c.From.InstanceId)}.{c.From.TerminalId}";
    var to = $"{tagOf.GetValueOrDefault(c.To.InstanceId, c.To.InstanceId)}.{c.To.TerminalId}";
    Console.WriteLine($"  {c.Id,-6}{from,-16} -> {to,-16} {c.Gauge} {c.Color} {c.Circuit}");
}

var scene = Layout.Build(contract);
Console.WriteLine();
Console.WriteLine($"elevation     : {scene.Rects.Count} rects, {scene.Texts.Count} texts across 4 views");

var schematic = SchematicLayout.Build(contract, out var boundRelay);
Console.WriteLine(
    $"schematic     : bound to {boundRelay ?? "(none)"} — " +
    $"{schematic.Lines.Count} wires, {schematic.Circles.Count} nodes, " +
    $"{schematic.Rects.Count} boundary, {schematic.Texts.Count} labels");

var terminals = TerminalBlockLayout.Build(contract, out var tbStrips);
Console.WriteLine($"term-blocks   : {tbStrips} strips — {terminals.Rects.Count} outlines, {terminals.Texts.Count} labels");

foreach (var s in Schedules.BuildAll(contract))
{
    Console.WriteLine();
    Console.WriteLine($"== {s.Title} ==");
    Console.WriteLine("  " + string.Join(" | ", s.Headers));
    foreach (var row in s.Rows)
        Console.WriteLine("  " + string.Join(" | ", row));
}
return 0;
