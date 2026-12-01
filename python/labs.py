import json, math, random, statistics, sys

SEED=42
random.seed(SEED)

def result(metrics, assertions, output):
    passed=all(item[1] for item in assertions)
    print(json.dumps({"status":"passed" if passed else "failed","metrics":metrics,"assertions":[{"label":label,"passed":ok} for label,ok in assertions],"output":output,"seed":SEED,"runtime":sys.version.split()[0]}))

def linear_regression():
    xs=[0,1,2,3,4,5]; ys=[1,3,5,7,9,11]; w=b=0.0; rate=.03
    start=sum((y-(w*x+b))**2 for x,y in zip(xs,ys))/len(xs)
    for _ in range(1200):
        errors=[w*x+b-y for x,y in zip(xs,ys)]
        w-=rate*2*sum(e*x for e,x in zip(errors,xs))/len(xs); b-=rate*2*sum(errors)/len(xs)
    end=sum((y-(w*x+b))**2 for x,y in zip(xs,ys))/len(xs)
    result({"initial_mse":start,"final_mse":end,"weight":w,"bias":b},[("loss decreased",end<start),("slope learned",abs(w-2)<.02)],"Gradient descent learned y ≈ 2x + 1.")

def classification_metrics():
    labels=[1,1,1,1,0,0,0,0]; scores=[.95,.76,.55,.42,.71,.31,.2,.05]; threshold=.5
    pred=[int(x>=threshold) for x in scores]; tp=sum(a==b==1 for a,b in zip(labels,pred)); fp=sum(a==0 and b==1 for a,b in zip(labels,pred)); fn=sum(a==1 and b==0 for a,b in zip(labels,pred))
    precision=tp/(tp+fp); recall=tp/(tp+fn); f1=2*precision*recall/(precision+recall)
    result({"precision":precision,"recall":recall,"f1":f1},[("metrics bounded",all(0<=x<=1 for x in [precision,recall,f1])),("false positives visible",fp>0)],"Thresholds trade false positives against false negatives.")

def decision_tree():
    labels=[0,0,1,1,1,0]
    def gini(items):
        if not items:return 0
        p=sum(items)/len(items);return 1-p*p-(1-p)*(1-p)
    parent=gini(labels); left=labels[:2];right=labels[2:]; weighted=len(left)/6*gini(left)+len(right)/6*gini(right); gain=parent-weighted
    result({"parent_gini":parent,"weighted_gini":weighted,"gain":gain},[("split reduces impurity",gain>0)],"The selected split makes child nodes purer.")

def kmeans():
    points=[(0,0),(0,1),(1,0),(8,8),(8,9),(9,8)]; centers=[points[0],points[-1]]
    for _ in range(10):
        groups=[[],[]]
        for p in points: groups[min(range(2),key=lambda i:(p[0]-centers[i][0])**2+(p[1]-centers[i][1])**2)].append(p)
        centers=[(sum(x for x,_ in g)/len(g),sum(y for _,y in g)/len(g)) for g in groups]
    inertia=sum(min((p[0]-c[0])**2+(p[1]-c[1])**2 for c in centers) for p in points)
    result({"inertia":inertia,"cluster_count":len(centers)},[("two clusters found",len(centers)==2),("compact clusters",inertia<5)],f"Centroids: {centers}")

def anomaly_threshold():
    values=[10,11,9,10,12,8,10,45]; mean=statistics.mean(values[:-1]); sigma=statistics.pstdev(values[:-1]); scores=[abs((x-mean)/sigma) for x in values]; flagged=sum(x>3 for x in scores)
    result({"max_z_score":max(scores),"flagged":flagged},[("outlier detected",flagged==1)],"A business policy converts anomaly scores into review actions.")

def recommendation():
    relevant={"b","d"}; ranked=["b","a","d"]; k=3; precision=len(relevant.intersection(ranked[:k]))/k; recall=len(relevant.intersection(ranked[:k]))/len(relevant)
    result({"precision_at_3":precision,"recall_at_3":recall},[("all relevant retrieved",recall==1)],"Ranking metrics evaluate the useful items near the top.")

def neural_forward():
    x=[1.0,-.5]; weights=[[.8,.2],[-.3,.9]]; hidden=[max(0,sum(a*b for a,b in zip(row,x))) for row in weights]; output=1/(1+math.exp(-sum(hidden)))
    result({"activation_1":hidden[0],"activation_2":hidden[1],"output":output},[("probability bounded",0<output<1)],"Affine transforms and nonlinear activations compose a network.")

def image_filter():
    image=[[0,0,0],[0,1,1],[0,1,1]]; kernel=[[-1,0],[0,1]]; response=sum(image[i][j]*kernel[i][j] for i in range(2) for j in range(2))
    result({"edge_response":response},[("edge activates",response!=0)],"A shared kernel responds to a local contrast pattern.")

def embeddings():
    a=[1,.2,0]; b=[.9,.3,.1]; c=[0,.1,1]
    cosine=lambda x,y:sum(i*j for i,j in zip(x,y))/(math.sqrt(sum(i*i for i in x))*math.sqrt(sum(j*j for j in y)))
    near=cosine(a,b);far=cosine(a,c)
    result({"related_similarity":near,"unrelated_similarity":far},[("related vectors closer",near>far)],"Cosine similarity compares vector direction.")

def attention():
    scores=[1.0,.2,-.4]; ex=[math.exp(x) for x in scores]; weights=[x/sum(ex) for x in ex]; value=sum(w*v for w,v in zip(weights,[1,2,4]))
    result({"weight_sum":sum(weights),"attended_value":value,"top_weight":max(weights)},[("softmax normalized",abs(sum(weights)-1)<1e-9)],"Attention produces a weighted mixture of values.")

def diffusion():
    clean=[0.,1.,0.]; noisy=[x+n for x,n in zip(clean,[.4,-.3,.2])]; denoised=[x-n*.9 for x,n in zip(noisy,[.4,-.3,.2])]; before=sum((a-b)**2 for a,b in zip(clean,noisy));after=sum((a-b)**2 for a,b in zip(clean,denoised))
    result({"noisy_mse":before/3,"denoised_mse":after/3},[("denoising improves signal",after<before)],"Diffusion generation learns to reverse a noise process.")

def rag_retrieval():
    docs={"bedrock":"foundation models generation agents","sagemaker":"train deploy machine learning models","cloudtrail":"records aws api activity"}; query=set("train machine learning".split()); scores={k:len(query.intersection(v.split())) for k,v in docs.items()}; best=max(scores,key=scores.get)
    result({"top_score":scores[best],"recall_at_1":1 if best=="sagemaker" else 0},[("relevant chunk retrieved",best=="sagemaker")],f"Top chunk: {best}. Retrieval is evaluated separately from generation.")

LABS={name:fn for name,fn in list(globals().items()) if callable(fn) and name in {"linear_regression","classification_metrics","decision_tree","kmeans","anomaly_threshold","recommendation","neural_forward","image_filter","embeddings","attention","diffusion","rag_retrieval"}}
lab=sys.argv[1].replace("-","_") if len(sys.argv)>1 else ""
if lab not in LABS: raise SystemExit("Unsupported lab")
LABS[lab]()
