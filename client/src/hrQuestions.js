// 200 common HR questions, 20 in each category. Edit freely: one question per line.
const list = (text) => text.trim().split('\n');

export const HR = {
  'Introduction and background': list(`
Introduce yourself.
Walk me through your resume.
Tell me something about yourself that is not on your resume.
How would you describe yourself in three words?
Tell me about your family background.
Tell me about your hometown.
Why did you choose your degree and branch?
Why did you choose your college?
Which subject did you enjoy the most, and why?
Which subject did you find the hardest, and how did you handle it?
What are your hobbies and interests?
What do you do in your free time?
Who is your role model, and why?
What achievement are you most proud of?
How have your college years changed you?
What did you learn outside the classroom?
Tell me about any clubs or societies you joined.
What was the most memorable moment of your college life?
Explain any gap or low marks in your academic record.
What would your friends say about you?`),
  'Strengths and weaknesses': list(`
What are your greatest strengths?
What is your biggest weakness?
What are you doing to improve your weakness?
What makes you different from other candidates?
What skill are you best at?
What skill do you most need to develop?
What feedback have you received most often?
What criticism was the hardest for you to hear?
How would your professors describe your weaknesses?
Are you a perfectionist?
How organised are you?
How good are you at communicating your ideas?
Are you comfortable speaking in front of a group?
What do you find difficult about working with others?
What motivates you?
What demotivates you?
How do you keep yourself disciplined?
What habit would you like to change?
How confident are you, on a scale of 1 to 10, and why?
What is one thing people misunderstand about you?`),
  'Why should we hire you': list(`
Why should we hire you?
Why do you want this job?
Why do you want to work at our company?
What do you know about our company?
What do you know about our products or services?
What can you contribute in your first year?
Why did you apply for this role?
What do you understand about this role?
Which of your skills fit this job best?
You have no work experience, so why should we choose you?
Why should we not hire you?
What will you do in your first 30 days?
What kind of company do you want to work for?
What do you expect from us?
What interests you about our industry?
How did you hear about this opportunity?
Are you interviewing with other companies?
If you had two offers, how would you choose?
What would make you turn down our offer?
Sell yourself to me in one minute.`),
  'Career goals': list(`
Where do you see yourself in five years?
Where do you see yourself in ten years?
What are your short-term goals?
What are your long-term goals?
What is your dream job?
How does this role fit your career plan?
Do you plan to study further?
Would you prefer a technical path or a management path?
Do you want to start your own company someday?
How long do you plan to stay with us?
What does success mean to you?
What do you want to learn in your next job?
How do you plan to keep your skills up to date?
Which technology do you want to master, and why?
What have you learned on your own recently?
Why did you choose software as a career?
If not this career, what would you have done?
What would make you feel your work matters?
What position do you want to reach eventually?
What are you doing today to reach your goals?`),
  'Teamwork and leadership': list(`
Do you prefer working alone or in a team?
Tell me about a time you worked in a team.
What role do you usually play in a team?
Tell me about a time you led a team.
What makes a good leader?
Are you a leader or a follower?
How would you handle a teammate who is not contributing?
Tell me about a conflict in your team and how you resolved it.
What do you do when you disagree with your team?
How do you handle a difficult teammate?
Tell me about a time you helped a teammate.
How would you motivate a team that has lost interest?
How do you divide work in a group project?
What would you do if your idea were rejected?
Tell me about a time you accepted someone else's idea over yours.
How do you give feedback to others?
How do you work with people very different from you?
What would you do if two teammates were fighting?
Tell me about a time you took initiative.
How do you make sure everyone is heard?`),
  'Challenges and failures': list(`
Tell me about a challenge you faced and how you overcame it.
Tell me about your biggest failure.
What did you learn from a mistake you made?
Tell me about a time you missed a deadline.
Tell me about a time a project went wrong.
Describe the hardest decision you have made.
Tell me about a time you received negative feedback.
How do you react when you fail?
Tell me about a time you had to learn something very fast.
Describe a problem you solved in a creative way.
Tell me about a time plans changed suddenly.
What is the biggest risk you have taken?
Tell me about a goal you did not achieve.
Tell me about a time you wanted to give up.
Describe a time you went beyond what was expected.
Tell me about a time you persuaded someone.
Tell me about a time you were wrong.
How did you handle a heavy workload during exams or projects?
Tell me about a time you solved a problem without any help.
What would you do differently if you restarted college?`),
  'Pressure and work habits': list(`
How do you handle stress?
How do you work under pressure?
How do you manage your time?
How do you prioritise when everything is urgent?
How do you handle tight deadlines?
What do you do when you are stuck on a problem?
When do you ask for help?
How do you avoid mistakes in your work?
How do you handle repetitive work?
How do you stay focused?
What does a productive day look like for you?
How do you balance work and personal life?
How do you respond to sudden changes in priorities?
How do you handle being criticised in front of others?
What would you do if you had nothing to do at work?
What would you do if given a task you have never done before?
How do you plan a large task?
Do you prefer clear instructions or freedom?
How quickly do you adapt to new tools?
What kind of manager do you work best with?`),
  'Situations and ethics': list(`
What would you do if you saw a colleague cheating?
What would you do if your manager gave you wrong instructions?
What would you do if you knew you could not meet a deadline?
What would you do if you found a serious bug just before release?
What would you do if a client were angry with you?
How would you say no to extra work?
What would you do if a teammate took credit for your work?
What would you do if you made a costly mistake that nobody noticed?
What does integrity mean to you?
Have you ever had to choose between speed and quality?
What would you do if you disagreed with a company policy?
How would you handle confidential information?
What would you do if your manager were unfair to you?
What would you do if asked to do something unethical?
How would you handle two managers giving conflicting tasks?
What would you do if you did not understand your manager's explanation?
How would you react if a junior corrected you?
What would you do if your project were cancelled suddenly?
Is it ever acceptable to lie at work?
What would you do if you were given a role you did not want?`),
  'Salary and practical matters': list(`
What are your salary expectations?
Is salary or learning more important to you?
Are you willing to relocate?
Are you willing to travel for work?
Are you comfortable working night shifts?
Are you willing to work on weekends when needed?
When can you join?
Are you willing to sign a service bond?
Do you prefer working from home or from the office?
Are you flexible about the technology you work on?
Are you comfortable with a role in testing or support?
Would you accept a different location from the one you applied for?
Do you have any other commitments during working hours?
Do you have any backlogs?
Are you planning to take any competitive exams?
What would you do if we offered less than you expected?
Why are you looking for an internship or job now?
Can you complete the full internship duration?
Are you comfortable with a probation period?
What benefits matter most to you?`),
  'Closing and unusual questions': list(`
Do you have any questions for us?
Is there anything else you want us to know?
How do you think this interview went?
How would you rate me as an interviewer?
What is the best advice you have received?
What book or video influenced you recently?
What recent technology news caught your attention?
What do you think about artificial intelligence changing jobs?
If you could change one thing about your education, what would it be?
Which three items would you take to a deserted island?
If you were an animal, which would you be and why?
How would you explain the internet to a child?
Sell me this pen.
What would you do if you won a large lottery?
Who would you like to have dinner with, and why?
Are you a hard worker or a smart worker?
Would you rather be liked or respected?
What makes you angry?
Tell me something that made you happy recently.
Why should we remember you?`),
};
