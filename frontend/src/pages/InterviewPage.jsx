import React from 'react';
import { useParams } from 'react-router-dom';
import InterviewRoom from '../components/InterviewRoom';

const InterviewPage = () => {
  const { interviewId } = useParams();

  if (!interviewId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Interview not found</h1>
          <p className="text-gray-600 mt-2">The interview ID is missing or invalid.</p>
        </div>
      </div>
    );
  }

  return <InterviewRoom interviewId={interviewId} />;
};

export default InterviewPage;
