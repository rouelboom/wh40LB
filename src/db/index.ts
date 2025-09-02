import { createClient } from '@supabase/supabase-js';
import type { User, CreateUserData } from '../types';

export class DatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DatabaseError';
  }
}

// Check if Supabase environment variables are available
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let supabase: any = null;

if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey);
} else {
  console.warn('Supabase not configured. Please connect to Supabase to enable authentication.');
}

export const userDb = {
  createUser: async (userData: CreateUserData): Promise<User> => {
    if (!supabase) {
      throw new DatabaseError('Database not configured. Please connect to Supabase first.');
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
      });

      if (authError) throw new DatabaseError(authError.message);

      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .insert([
          {
            id: authData.user?.id,
            email: userData.email,
            username: userData.username,
            preferred_faction: userData.preferredFaction,
            date_joined: new Date().toISOString(),
          },
        ])
        .select()
        .single();

      if (profileError) throw new DatabaseError(profileError.message);

      return {
        id: profileData.id,
        email: profileData.email,
        username: profileData.username,
        preferredFaction: profileData.preferred_faction,
        dateJoined: profileData.date_joined,
      };
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Failed to create user');
    }
  },

  verifyUser: async (email: string, password: string): Promise<User> => {
    if (!supabase) {
      throw new DatabaseError('Database not configured. Please connect to Supabase first.');
    }

    try {
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw new DatabaseError(authError.message);

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select()
        .eq('id', authData.user.id)
        .single();

      if (userError) throw new DatabaseError(userError.message);

      return {
        id: userData.id,
        email: userData.email,
        username: userData.username,
        preferredFaction: userData.preferred_faction,
        dateJoined: userData.date_joined,
      };
    } catch (err) {
      if (err instanceof DatabaseError) throw err;
      throw new DatabaseError('Invalid email or password');
    }
  },
};