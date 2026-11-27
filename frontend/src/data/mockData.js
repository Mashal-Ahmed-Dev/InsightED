// Mock user data
export const mockUsers = [
  { userId: 1, username: 'student1', passwordHash: '$2a$10$examplehash1', role: 'student', status: 'active' },
  { userId: 2, username: 'student2', passwordHash: '$2a$10$examplehash2', role: 'student', status: 'active' },
  { userId: 3, username: 'student3', passwordHash: '$2a$10$examplehash3', role: 'student', status: 'inactive' },
  { userId: 4, username: 'student4', passwordHash: '$2a$10$examplehash4', role: 'student', status: 'active' },
  { userId: 5, username: 'student5', passwordHash: '$2a$10$examplehash5', role: 'student', status: 'active' },
  { userId: 6, username: 'teacher1', passwordHash: '$2a$10$examplehash6', role: 'teacher', status: 'active' },
  { userId: 7, username: 'teacher2', passwordHash: '$2a$10$examplehash7', role: 'teacher', status: 'active' },
];

// Mock student data
export const mockStudents = [
  { regNumber: 'AB12-CDE-345', name: 'John Doe', program: 'BSE', department: 'Computer Science', batch: '2020', userId: 1 },
  { regNumber: 'CD34-EFG-678', name: 'Jane Smith', program: 'BSE', department: 'Electrical Engineering', batch: '2021', userId: 2 },
  { regNumber: 'EF56-GHI-901', name: 'Bob Johnson', program: 'MS', department: 'Mechanical Engineering', batch: '2019', userId: 3 },
  { regNumber: 'GH78-IJK-234', name: 'Alice Brown', program: 'BSE', department: 'Civil Engineering', batch: '2022', userId: 4 },
  { regNumber: 'IJ90-KLM-567', name: 'Charlie Wilson', program: 'PhD', department: 'Computer Science', batch: '2018', userId: 5 },
];

// Function to combine student and user data
export const getCombinedStudentData = () => {
  return mockStudents.map(student => {
    const user = mockUsers.find(u => u.userId === student.userId);
    return {
      ...student,
      ...user,
    };
  });
};
