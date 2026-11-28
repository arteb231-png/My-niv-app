import json,csv,numpy as np
allsum={}
for i in range(1,6):
    v=f"short0{i}"
    rows=list(csv.DictReader(open(f"analysis/data/{v}.csv"))); F=lambda k:np.array([float(r[k]) for r in rows])
    sim=np.array(json.load(open(f"analysis/data/{v}_cuts.json"))["sim_prev"])
    tx,ty,zm,rot,res=F("tx"),F("ty"),F("zoom"),F("rot"),F("resid")
    S=json.load(open(f"analysis/data/{v}_shots2.json"))
    kinds={"cut":0,"dissolve":0,"pan":0}
    for sh in S["shots"][1:]:
        b=sh["start"]; w=slice(max(1,b-7),b+8)
        sw=sim[w]; mn=sw.min(); j=int(np.argmin(sw))
        others=np.delete(sw,j)
        pan=np.abs(tx[w]).sum()+np.abs(ty[w]).sum()
        if mn<0.55 and others.min()>mn+0.25: k="cut"
        elif pan>500: k="pan"
        else: k="dissolve"
        sh["transition_in"]=k; kinds[k]+=1
        sh["max_frame_pan_px"]=round(float(np.abs(tx[w]).max()),1)
    # per shot camera
    for sh in S["shots"]:
        a,b=sh["start"]+1,sh["end"]
        if b<=a: continue
        sl=slice(a,b+1)
        sh["pan_x"]=round(float(tx[sl].sum()),1); sh["pan_y"]=round(float(ty[sl].sum()),1)
        sh["zoom"]=round(float(np.prod(zm[sl])),3); sh["rot"]=round(float(rot[sl].sum()),2)
        sh["speed_px_s"]=round(float(np.hypot(tx[sl],ty[sl]).mean()*30),1)
        sh["shake"]=round(float(np.std(np.diff(tx[sl]))+np.std(np.diff(ty[sl])) if b-a>3 else 0),2)
        sh["static"]=bool(np.hypot(tx[sl],ty[sl]).mean()<0.3 and abs(np.log(sh["zoom"]))<0.01)
    json.dump(S,open(f"analysis/data/{v}_shots_final.json","w"),indent=1)
    sh=S["shots"]; d=np.array([x["dur"] for x in sh])
    zooms=np.array([x.get("zoom",1) for x in sh])
    allsum[v]=dict(frames=len(rows),shots=len(sh),shot_median_s=round(float(np.median(d)),2),shot_mean_s=round(float(d.mean()),2),
        shots_under_1s=int((d<1).sum()),transitions=kinds,
        luma_mean=round(float(F("luma").mean()),1),luma_p5_p95=[round(float(np.percentile(F("luma"),5)),1),round(float(np.percentile(F("luma"),95)),1)],
        contrast_mean=round(float(F("contrast").mean()),1),black_p05=round(float(F("p05").mean()),1),white_p95=round(float(F("p95").mean()),1),
        crushed_pct=round(float(F("crush").mean()*100),2),clipped_pct=round(float(F("clip").mean()*100),2),
        saturation=round(float(F("sat").mean()),3),warm_r_minus_b=round(float(F("warm").mean()),3),lab_a=round(float(F("a").mean()),1),lab_b=round(float(F("bb").mean()),1),
        static_shots=sum(x.get("static",False) for x in sh),push_in_shots=int((zooms>1.03).sum()),pull_out_shots=int((zooms<0.97).sum()),
        median_cam_speed_px_s=round(float(np.median([x.get("speed_px_s",0) for x in sh])),1),
        frames_moving_pct=round(float((np.hypot(tx,ty)>0.5).mean()*100),1),
        mean_rot_deg_per_shot=round(float(np.mean([abs(x.get("rot",0)) for x in sh])),2))
json.dump(allsum,open("analysis/data/summary.json","w"),indent=1)
for k,v in allsum.items(): print(k,v)
