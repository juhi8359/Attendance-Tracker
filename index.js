const express = require('express');
const app = express();
const fs = require('fs');
const path = require('path');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('view engine', 'ejs');
app.use(express.static(path.join(__dirname, 'public')));
app.use('/bootstrap', express.static(path.join(__dirname, 'node_modules', 'bootstrap', 'dist')));

app.get('/', function (req, res) {
  res.render('login');
});

app.post('/home', function (req, res) {
  const email = req.body.email;
  const pass = req.body.password;
  if (email == "admin@gmail.com" && pass == "admin1234") {
    res.render("Admin");
  }
  else if (email == "stud@gmail.com" && pass == "stud1234") {
    const data = fs.readFileSync(path.join(__dirname, "students.json"));
    const students = JSON.parse(data);

    students.forEach(student => {
      const attendance = student.attendance || {};
      student.totalClasses = Object.keys(attendance).length;
      student.totalPresent = Object.values(attendance).filter(s => s === "Present").length;
      student.Percentage = student.totalClasses > 0
        ? ((student.totalPresent / student.totalClasses) * 100).toFixed(2)
        : 0;
    });

    res.render("student", { students });
  }
});

// Attendance page
app.get("/attendance", function (req, res) {
  const data = fs.readFileSync(path.join(__dirname, 'students.json'));
  const students = JSON.parse(data);
  const today = new Date().toISOString().split("T")[0];

  const alreadyMarked = students.some(student => student.attendance[today]);
  if (alreadyMarked) {
    res.render("attendanceDone", { today, edit: false });   // ✅ fix here
  } else {
    res.render("attendance", { students, today, edit: false });  // ✅ fix here
  }
});

// Edit attendance
app.get("/attendance/edit", function (req, res) {
  const data = fs.readFileSync(path.join(__dirname, "students.json"));
  const students = JSON.parse(data);
  const today = new Date().toISOString().split("T")[0];

  res.render("attendance", { students, today, edit: true });  // ✅ edit mode
});

// Save attendance
app.post("/attendance", function (req, res) {
  const data = fs.readFileSync(path.join(__dirname, "students.json"));
  const students = JSON.parse(data);
  const today = new Date().toISOString().split("T")[0];

  students.forEach(student => {
    const status = req.body[`status_${student.roll}`];
    if (!student.attendance) {
      student.attendance = {};
    }
    student.attendance[today] = status;
  });

  fs.writeFileSync(
    path.join(__dirname, "students.json"),
    JSON.stringify(students, null, 2)
  );

  res.render("Attendancesaved");
});

app.get("/Admin", function (req, res) {
  res.render("Admin");
});

app.get("/addStudent", function (req, res) {
  res.render("addStudent");
});

app.post("/addStudent", (req, res) => {
  const data = fs.readFileSync(path.join(__dirname, "students.json"));
  const students = JSON.parse(data);

  const newStudent = {
    roll: req.body.roll,
    name: req.body.name,
    attendance: {}
  };
    if (students.some(student => student.roll === req.body.roll)) {
      return res.render("addStudent", { error: `⚠️ Student with roll ${req.body.roll} already exists!` });
  }
  else{
  students.push(newStudent);
  }

  fs.writeFileSync(
    path.join(__dirname, "students.json"),
    JSON.stringify(students, null, 2)
  );

  res.render("studentAdded", { student: newStudent });
});

app.get("/record", (req, res) => {
  const data = fs.readFileSync(path.join(__dirname, "students.json"));
  const students = JSON.parse(data);

  let dates = new Set();
  students.forEach(student => {
    if (student.attendance) {
      Object.keys(student.attendance).forEach(date => dates.add(date));
    }

    const attendance = student.attendance || {};
    student.totalClasses = Object.keys(attendance).length;
    student.totalPresent = Object.values(attendance).filter(s => s === "Present").length;
    student.Percentage = student.totalClasses > 0 
      ? ((student.totalPresent / student.totalClasses) * 100).toFixed(2)
      : 0;
  });

  dates = Array.from(dates);

  res.render("record", { students, dates });
});
app.get("/download-report", (req, res) => {
  const data = fs.readFileSync(path.join(__dirname, "students.json"));
  const students = JSON.parse(data);

  let dates = new Set();
  students.forEach(student => {
    if (student.attendance) {
      Object.keys(student.attendance).forEach(date => dates.add(date));
    }
  });
  dates = Array.from(dates);

  let csv = "Roll No,Name," + dates.join(",") + ",Total Classes,Total Present,Percentage\n";

  students.forEach(student => {
    const attendance = student.attendance || {};
    student.totalClasses = Object.keys(attendance).length;
    student.totalPresent = Object.values(attendance).filter(s => s === "Present").length;
    student.Percentage = student.totalClasses > 0 
      ? ((student.totalPresent / student.totalClasses) * 100).toFixed(2) 
      : 0;

    let row = `${student.roll},${student.name}`;
    dates.forEach(date => {
      row += `,${attendance[date] || "N/A"}`;
    });
    row += `,${student.totalClasses},${student.totalPresent},${student.Percentage}`;
    csv += row + "\n";
  });

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=attendance_report.csv");
  res.send(csv);
});


app.listen(3000, function () {
  console.log('running');
});
