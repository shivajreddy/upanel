using System;
using System.Collections.Generic;
using Autodesk.AutoCAD.Colors;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.Geometry;
using UPanel.Contract;

namespace UPanel.AutoCAD;

/// <summary>Renders a neutral <see cref="Scene"/> into AutoCAD model space.</summary>
public static class AcadDrawing
{
    private const string RegAppName = "UPANEL";

    public static void Draw(Database db, Scene scene)
    {
        using Transaction tr = db.TransactionManager.StartTransaction();

        var bt = (BlockTable)tr.GetObject(db.BlockTableId, OpenMode.ForRead);
        var ms = (BlockTableRecord)tr.GetObject(bt[BlockTableRecord.ModelSpace], OpenMode.ForWrite);

        EnsureLayer(tr, db, SceneLayout.LayerPanel, 5); // blue
        EnsureLayer(tr, db, SceneLayout.LayerComponent, 3); // green
        EnsureLayer(tr, db, SceneLayout.LayerText, 7); // white/black
        EnsureLayer(tr, db, TypicalCircuits.LayerWire, 4); // schematic wires - cyan
        EnsureLayer(tr, db, TypicalCircuits.LayerBoundary, 8); // relay boundary - gray
        EnsureRegApp(tr, db, RegAppName);

        foreach (SceneRect r in scene.Rects)
        {
            Polyline pl = MakeRectangle(r.X, r.Y, r.W, r.H);
            pl.Layer = r.Layer;
            ms.AppendEntity(pl);
            tr.AddNewlyCreatedDBObject(pl, true);

            if (!string.IsNullOrEmpty(r.InstanceId))
                AttachInstanceId(pl, r.InstanceId!); // traceability for future regen
        }

        foreach (SceneText t in scene.Texts)
        {
            var txt = new DBText
            {
                Position = new Point3d(t.X, t.Y, 0),
                Height = t.Height,
                TextString = t.Value,
                Layer = t.Layer,
            };
            ms.AppendEntity(txt);
            tr.AddNewlyCreatedDBObject(txt, true);
        }

        foreach (SceneLine ln in scene.Lines)
        {
            var pl = new Polyline();
            for (var i = 0; i < ln.Points.Count; i++)
                pl.AddVertexAt(i, new Point2d(ln.Points[i].X, ln.Points[i].Y), 0, 0, 0);
            pl.Layer = ln.Layer;
            ms.AppendEntity(pl);
            tr.AddNewlyCreatedDBObject(pl, true);
        }

        foreach (SceneCircle c in scene.Circles)
        {
            var circ = new Circle(new Point3d(c.X, c.Y, 0), Vector3d.ZAxis, c.R) { Layer = c.Layer };
            ms.AppendEntity(circ);
            tr.AddNewlyCreatedDBObject(circ, true);
        }

        tr.Commit();
    }

    /// <summary>Renders schedule tables (BOM / nameplate / from-to) as native AutoCAD Tables in a row below the panels.</summary>
    public static void DrawSchedules(Database db, IReadOnlyList<Schedule> schedules)
    {
        using Transaction tr = db.TransactionManager.StartTransaction();
        var bt = (BlockTable)tr.GetObject(db.BlockTableId, OpenMode.ForRead);
        var ms = (BlockTableRecord)tr.GetObject(bt[BlockTableRecord.ModelSpace], OpenMode.ForWrite);
        EnsureLayer(tr, db, SceneLayout.LayerText, 7);

        const double colW = 5.0, gap = 4.0;
        double x = 0;
        foreach (Schedule s in schedules)
        {
            DrawTable(ms, tr, db, s, new Point3d(x, -6, 0), colW);
            x += s.Headers.Count * colW + gap;
        }

        tr.Commit();
    }

    private static void DrawTable(BlockTableRecord ms, Transaction tr, Database db, Schedule sched, Point3d pos, double colW)
    {
        int cols = sched.Headers.Count;
        int rows = 2 + sched.Rows.Count; // title + header + data

        var t = new Table { TableStyle = db.Tablestyle, Position = pos, Layer = SceneLayout.LayerText };
        t.SetSize(rows, cols);

        for (var col = 0; col < cols; col++)
            t.Columns[col].Width = colW;

        t.Cells[0, 0].TextString = sched.Title;
        t.Cells[0, 0].TextHeight = 0.5;

        for (var col = 0; col < cols; col++)
        {
            t.Cells[1, col].TextString = sched.Headers[col];
            t.Cells[1, col].TextHeight = 0.35;
        }

        for (var r = 0; r < sched.Rows.Count; r++)
            for (var col = 0; col < cols; col++)
            {
                t.Cells[2 + r, col].TextString = sched.Rows[r][col];
                t.Cells[2 + r, col].TextHeight = 0.3;
            }

        t.GenerateLayout();
        ms.AppendEntity(t);
        tr.AddNewlyCreatedDBObject(t, true);
    }

    private static Polyline MakeRectangle(double x, double y, double w, double h)
    {
        var pl = new Polyline();
        pl.AddVertexAt(0, new Point2d(x, y), 0, 0, 0);
        pl.AddVertexAt(1, new Point2d(x + w, y), 0, 0, 0);
        pl.AddVertexAt(2, new Point2d(x + w, y + h), 0, 0, 0);
        pl.AddVertexAt(3, new Point2d(x, y + h), 0, 0, 0);
        pl.Closed = true;
        return pl;
    }

    private static void EnsureLayer(Transaction tr, Database db, string name, short aci)
    {
        var lt = (LayerTable)tr.GetObject(db.LayerTableId, OpenMode.ForRead);
        if (lt.Has(name))
            return;
        lt.UpgradeOpen();
        var ltr = new LayerTableRecord
        {
            Name = name,
            Color = Color.FromColorIndex(ColorMethod.ByAci, aci),
        };
        lt.Add(ltr);
        tr.AddNewlyCreatedDBObject(ltr, true);
    }

    private static void EnsureRegApp(Transaction tr, Database db, string name)
    {
        var rat = (RegAppTable)tr.GetObject(db.RegAppTableId, OpenMode.ForRead);
        if (rat.Has(name))
            return;
        rat.UpgradeOpen();
        var rec = new RegAppTableRecord { Name = name };
        rat.Add(rec);
        tr.AddNewlyCreatedDBObject(rec, true);
    }

    private static void AttachInstanceId(Entity e, string instanceId)
    {
        e.XData = new ResultBuffer(
            new TypedValue((int)DxfCode.ExtendedDataRegAppName, RegAppName),
            new TypedValue((int)DxfCode.ExtendedDataAsciiString, instanceId));
    }
}
