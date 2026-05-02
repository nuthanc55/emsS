require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const connectDB = require('../config/db');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const Attendance = require('../models/Attendance');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');

const seed = async () => {
  await connectDB();

  console.log('🌱 Clearing old data...');
  await Promise.all([
    User.deleteMany(), Employee.deleteMany(), Department.deleteMany(),
    Attendance.deleteMany(), Leave.deleteMany(), Payroll.deleteMany(),
  ]);

  // Create departments
  console.log('📁 Creating departments...');
  const depts = await Department.insertMany([
    { name: 'Engineering', description: 'Software and hardware engineering' },
    { name: 'Human Resources', description: 'HR and recruitment' },
    { name: 'Finance', description: 'Accounts and payroll' },
    { name: 'Marketing', description: 'Brand and digital marketing' },
    { name: 'Operations', description: 'Day-to-day operations' },
  ]);

  const [engDept, hrDept, finDept, mktDept, opsDept] = depts;

  // Create Admin user
  console.log('👤 Creating users...');
  const adminUser = await User.create({
    name: 'Admin User',
    email: 'admin@ems.com',
    password: 'admin123',
    role: 'admin',
  });

  // Employee data
  const employeeData = [
    { name: 'Rajesh Kumar', email: 'rajesh@ems.com', phone: '9876543210', department: engDept._id, designation: 'Senior Engineer', salary: 85000, gender: 'male', role: 'employee' },
    { name: 'Priya Sharma', email: 'priya@ems.com', phone: '9876543211', department: hrDept._id, designation: 'HR Manager', salary: 70000, gender: 'female', role: 'hr' },
    { name: 'Amit Patel', email: 'amit@ems.com', phone: '9876543212', department: finDept._id, designation: 'Finance Analyst', salary: 65000, gender: 'male', role: 'employee' },
    { name: 'Sunita Rao', email: 'sunita@ems.com', phone: '9876543213', department: mktDept._id, designation: 'Marketing Lead', salary: 72000, gender: 'female', role: 'employee' },
    { name: 'Vikram Singh', email: 'vikram@ems.com', phone: '9876543214', department: engDept._id, designation: 'Full Stack Developer', salary: 75000, gender: 'male', role: 'employee' },
    { name: 'Neha Gupta', email: 'neha@ems.com', phone: '9876543215', department: opsDept._id, designation: 'Operations Manager', salary: 68000, gender: 'female', role: 'employee' },
    { name: 'Rohit Mehta', email: 'rohit@ems.com', phone: '9876543216', department: engDept._id, designation: 'DevOps Engineer', salary: 80000, gender: 'male', role: 'employee' },
    { name: 'Kavitha Nair', email: 'kavitha@ems.com', phone: '9876543217', department: finDept._id, designation: 'Accountant', salary: 55000, gender: 'female', role: 'employee' },
    { name: 'Suresh Babu', email: 'suresh@ems.com', phone: '9876543218', department: mktDept._id, designation: 'Content Strategist', salary: 60000, gender: 'male', role: 'employee' },
    { name: 'Deepa Krishnan', email: 'deepa@ems.com', phone: '9876543219', department: hrDept._id, designation: 'Recruiter', salary: 58000, gender: 'female', role: 'employee' },
  ];

  const employees = [];
  for (let i = 0; i < employeeData.length; i++) {
    const data = employeeData[i];
    const employeeId = `EMP${String(i + 1).padStart(4, '0')}`;
    const joinDate = new Date(2023, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);

    const emp = await Employee.create({
      employeeId, name: data.name, email: data.email, phone: data.phone,
      department: data.department, designation: data.designation,
      salary: data.salary, joinDate, gender: data.gender,
      address: '123 Main Street, Bangalore, Karnataka',
    });

    const user = await User.create({
      name: data.name, email: data.email,
      password: employeeId, role: data.role, employee: emp._id,
    });

    emp.user = user._id;
    await emp.save();
    employees.push(emp);
  }

  // Set department heads
  await Department.findByIdAndUpdate(engDept._id, { head: employees[0]._id });
  await Department.findByIdAndUpdate(hrDept._id, { head: employees[1]._id });
  await Department.findByIdAndUpdate(finDept._id, { head: employees[2]._id });
  await Department.findByIdAndUpdate(mktDept._id, { head: employees[3]._id });
  await Department.findByIdAndUpdate(opsDept._id, { head: employees[5]._id });

  // Seed attendance for current month
  console.log('📅 Seeding attendance...');
  const statuses = ['present', 'present', 'present', 'present', 'absent', 'late', 'half-day'];
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();

  for (const emp of employees) {
    for (let day = 1; day <= Math.min(now.getDate(), daysInMonth); day++) {
      const date = new Date(now.getFullYear(), now.getMonth(), day);
      if (date.getDay() === 0 || date.getDay() === 6) continue; // Skip weekends
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      try {
        await Attendance.create({ employee: emp._id, date, status, checkIn: '09:00 AM', checkOut: '06:00 PM' });
      } catch (e) { /* skip duplicates */ }
    }
  }

  // Seed leave requests
  console.log('🏖️ Seeding leave requests...');
  const leaveTypes = ['annual', 'sick', 'casual'];
  const leaveStatuses = ['pending', 'approved', 'rejected'];
  for (let i = 0; i < 8; i++) {
    const emp = employees[Math.floor(Math.random() * employees.length)];
    const startDay = Math.floor(Math.random() * 20) + 1;
    try {
      await Leave.create({
        employee: emp._id,
        type: leaveTypes[i % leaveTypes.length],
        startDate: new Date(now.getFullYear(), now.getMonth(), startDay),
        endDate: new Date(now.getFullYear(), now.getMonth(), startDay + 2),
        reason: 'Personal reasons',
        status: leaveStatuses[i % leaveStatuses.length],
      });
    } catch (e) { /* skip */ }
  }

  // Seed payroll for current month
  console.log('💰 Seeding payroll...');
  const hrUser = await User.findOne({ role: 'hr' });
  for (const emp of employees) {
    try {
      const hra = emp.salary * 0.2;
      const pf = emp.salary * 0.12;
      const tax = emp.salary > 50000 ? emp.salary * 0.1 : 0;
      await Payroll.create({
        employee: emp._id,
        month: now.getMonth() + 1,
        year: now.getFullYear(),
        baseSalary: emp.salary,
        allowances: { hra, transport: 1500, medical: 1250, other: 0 },
        deductions: { pf, tax, other: 0 },
        workingDays: 26,
        presentDays: 22,
        status: 'generated',
        generatedBy: hrUser?._id || adminUser._id,
      });
    } catch (e) { /* skip */ }
  }

  console.log('\n✅ Seed complete!');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔑 Login Credentials:');
  console.log('  Admin  → admin@ems.com     / admin123');
  console.log('  HR     → priya@ems.com     / EMP0002');
  console.log('  Employee → rajesh@ems.com  / EMP0001');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  process.exit(0);
};

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
