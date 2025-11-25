const express = require('express');
const fs = require("fs");
const path = require('path');
const jwt=require("jsonwebtoken")
const app = express();
const cors = require('cors');

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname))
app.use(express.static(path.join(__dirname+"/../frontend")))

let users=fs.readFileSync("database/users.txt","utf-8")
if(users.length==0)
{
    fs.writeFileSync("database/users.txt",JSON.stringify([]))
};
let tid=Number(fs.readFileSync("database/todoid.txt","utf-8"));

users=JSON.parse(users)


function tkn(req,res)      // generate new token
{
    let em=req.body.email
    let un=req.username
    let token=jwt.sign({email:em, username: un}, "IamDeep123", {expiresIn: 60*3})
    res.status(200).json({message:"User logged in", token: token})
}


function checkexist(req,res,next){
    users=JSON.parse(fs.readFileSync("database/users.txt","utf-8"))
    if(users.length==0) users=[];
    let em=req.body.email
    let user=users.find(x=>{
        if(x.email==em) return x;
    })
    if(user==undefined) next()
    else
    {
        res.status(400).json({status: false})
        return;
    }
}

function write()
{
    fs.writeFileSync("database/todoid.txt",tid.toString())
    fs.writeFileSync("database/users.txt",JSON.stringify(users))
    return;
}

function auth(req,res,next){
    users=JSON.parse(fs.readFileSync("database/users.txt","utf-8"))

    let token=req.headers["token"]
    if(!token)
    {
        return res.status(400).json({message:false})
    }
    jwt.verify(token,"IamDeep123",(err,data)=>{

       if(err)
       {
            if(err.name === 'TokenExpiredError')
            { return res.status(400).json({message:"Session expired"}) }

            return res.status(400).json({message:"not found"})
       }
        req.email=data.email
        req.username= data.username
        next()
    })
    
}

// frontend
app.get("/landing",(req,res)=>{
    res.sendFile(path.join(__dirname+"/../frontend/signup.html"))
})

app.get("/dashboard",(req,res)=>{
    res.sendFile(path.join(__dirname+"/../frontend/dashboard.html"))
})

// backend routes

app.post('/signup', checkexist,  (req, res) => {
    let un=req.body.username
    let pwd=req.body.password
    let email=req.body.email

    let user={
        username:un,
        password:pwd,
        email:email,
        todos:[]
    }
    users.push(user)
    write();
    res.status(200).json({status: true})
});

app.post("/signin",(req,res,next)=>{    // login & generate new token for each device
    const em=req.body.email
    let user=users.find(x=>{
        if(x.email==em) return x;
    })
    if(user==undefined)
    {
        res.status(400).json({status:false}); return;
    }
    else if(user.password!=req.headers.password)
    {
        res.status(400).json({status: "incorrect"}); return;
    }
    req.username=user.username
    next()
}, tkn)

app.get("/checkusr",auth,(req,res)=>{
    res.send({username:req.username});
})

app.post("/todo", auth, (req,res)=> {       // adding todo
    const email=req.email
    let user=users.find(x=>{
            if(x.email==email) return x;
        })
    
    let todo=req.body.todo

    let obj={
        tid:tid,
        text:todo,
        sts:false
    }
    user.todos.push(obj)
    tid++;
    write()
    res.status(200).json({msg:"Todo added",todoid:tid-1})
})

// see all todos
app.get("/todos", auth, (req,res)=>{
    let email=req.email
    let user=users.find(x=>{
        if(x.email==email) return x;
    })

    let todos=user.todos
    todos.push({username: req.username})
    res.status(200).json(todos);
})

app.put("/update/:tid", auth, (req,res)=>{
    let todoid=req.params.tid
    const email=req.email
    let user=users.find(x=>{
        if(x.email==email) return x;
    })

    let todo=user.todos.find(x=>{
        if(x.tid==todoid) return x;
    })
    if(todo==undefined)
    {
        res.status(404).json({message:"not found"});
        return;
    }
    let sts= req.body.status
    let text= req.body.text
    if(sts!=undefined) // for updating only status
    {
        todo.sts=sts;
    }
    else
    {
        todo.text=text;
    }
    write();
    res.status(200).json({message:"Todo updated successfully!!"})
})

app.delete("/delete/:tid", auth, (req,res)=>{
    const email=req.email
    let todoid= req.params.tid
    let user=users.find(x=>{
        if(x.email==email) return x;
    })

    let todo=user.todos.find(x=>{
        if(x.tid==todoid) return x;
    })

    if(todo==undefined)
    {
        res.status(404).json({message:"not found"})
        return;
    }

    user.todos=user.todos.filter(x=> x.tid!=todoid)
    write();
    res.status(200).json({message:"Todo Deleted successfully!!"})
})

app.get("/summary", auth, (req,res)=>{
    const email= req.email
    let user= users.find(x=>{
        if(x.email==email) return x;
    })
    let finished=(user.todos.filter(x=>x.sts==true)).length;
    let running = user.todos.length - finished;

    res.status(200).json({finished:finished, running:running})
})

app.listen(3020);