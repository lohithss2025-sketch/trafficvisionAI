import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import Button from '../components/ui/Button';

const Unauthorized = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger-100 text-danger-600">
          <ShieldAlert size={32} />
        </div>
        <h1 className="text-3xl font-bold text-text mb-3">Access Restricted</h1>
        <p className="text-gray-500 mb-8">
          You do not have permission to view this page. Please contact an administrator if you believe this is an error.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} className="mr-2" />
            Go Back
          </Button>
          <Button onClick={() => navigate('/traffic-monitoring')}>
            Return to Traffic Monitoring
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Unauthorized;
