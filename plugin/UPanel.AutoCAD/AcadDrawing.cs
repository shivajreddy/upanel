using System;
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

        tr.Commit();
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
