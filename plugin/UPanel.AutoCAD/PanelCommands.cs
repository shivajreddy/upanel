using System;
using Autodesk.AutoCAD.ApplicationServices;
using Autodesk.AutoCAD.EditorInput;
using Autodesk.AutoCAD.Runtime;
using UPanel.Contract;
using AcadApp = Autodesk.AutoCAD.ApplicationServices.Application;

[assembly: CommandClass(typeof(UPanel.AutoCAD.PanelCommands))]

namespace UPanel.AutoCAD;

public class PanelCommands
{
    /// <summary>
    /// UPANELIMPORT: pick a uPanel contract JSON and draft the front, rear, and
    /// side (inside-left / inside-right) panel views with their components as boxes.
    /// Component internals come in the next stage.
    /// </summary>
    [CommandMethod("UPANELIMPORT")]
    public void ImportContract()
    {
        Document doc = AcadApp.DocumentManager.MdiActiveDocument;
        if (doc == null)
            return;

        Editor ed = doc.Editor;

        var fileOpts = new PromptOpenFileOptions("\nSelect uPanel contract JSON")
        {
            Filter = "uPanel contract (*.json)|*.json|All files (*.*)|*.*",
        };
        PromptFileNameResult fileRes = ed.GetFileNameForOpen(fileOpts);
        if (fileRes.Status != PromptStatus.OK)
            return;

        PanelContract contract;
        try
        {
            contract = ContractLoader.Load(fileRes.StringResult);
        }
        catch (System.Exception ex)
        {
            ed.WriteMessage($"\nuPanel: failed to read contract — {ex.Message}");
            return;
        }

        Scene elevation = SceneLayout.Build(contract);
        Scene schematic = SchematicLayout.Build(contract, out string? boundRelay);
        Scene terminals = TerminalBlockLayout.Build(contract, out int tbStrips);
        var schedules = Schedules.BuildAll(contract);

        using (doc.LockDocument())
        {
            AcadDrawing.Draw(doc.Database, elevation);
            AcadDrawing.Draw(doc.Database, schematic);
            AcadDrawing.Draw(doc.Database, terminals);
            AcadDrawing.DrawSchedules(doc.Database, schedules);
        }

        ed.WriteMessage(
            $"\nuPanel: drew '{contract.Panel.Name}' — {contract.Devices.Count} devices, " +
            $"{contract.Conductors.Count} wires, {tbStrips} TB strips, {schedules.Count} schedules. " +
            $"Schematic: {(boundRelay is null ? "none" : $"CT/PT/DC for {boundRelay}")}.");
        ed.Regen();
    }
}
