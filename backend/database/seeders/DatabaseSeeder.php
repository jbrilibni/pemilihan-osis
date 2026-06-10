<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Candidate;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Seed Admin User
        User::create([
            'name' => 'Admin OSIS',
            'email' => 'admin@osis.com',
            'password' => bcrypt('admin123'),
        ]);

        // 2. Seed Candidates
        Candidate::create([
            'candidate_number' => 1,
            'name' => 'Aditya Pratama & Siti Nurhaliza',
            'vision' => 'Mewujudkan OSIS yang aktif, inovatif, dan kolaboratif demi memajukan sekolah serta meningkatkan prestasi siswa.',
            'mission' => "1. Meningkatkan kedisiplinan dan rasa tanggung jawab siswa terhadap lingkungan sekolah.\n2. Mewadahi kreativitas siswa melalui kegiatan seni, budaya, dan olahraga.\n3. Menjalin komunikasi yang transparan dan terbuka antara siswa, pengurus OSIS, dan guru.",
            'photo' => 'https://api.dicebear.com/7.x/adventurer/svg?seed=Aditya',
        ]);

        Candidate::create([
            'candidate_number' => 2,
            'name' => 'Budi Santoso & Rania Safitri',
            'vision' => 'Menjadikan sekolah sebagai wadah pengembangan minat, bakat, serta akhlak mulia berlandaskan asas kekeluargaan dan gotong royong.',
            'mission' => "1. Menyelenggarakan kegiatan keagamaan dan sosial secara berkala.\n2. Membuat program inkubasi bakat minat siswa (mentoring ekstrakurikuler).\n3. Mengaktifkan forum diskusi mingguan untuk menyerap aspirasi seluruh siswa.",
            'photo' => 'https://api.dicebear.com/7.x/adventurer/svg?seed=Budi',
        ]);

        Candidate::create([
            'candidate_number' => 3,
            'name' => 'Clara Angelica & Dewa Made',
            'vision' => 'Menciptakan lingkungan sekolah yang ramah lingkungan, berbudaya literasi tinggi, dan berdaya saing global.',
            'mission' => "1. Mempelopori gerakan zero-waste dan penghijauan di lingkungan sekolah.\n2. Mengadakan festival literasi tahunan, klub debat bahasa Inggris, dan kompetisi saintek.\n3. Memaksimalkan publikasi prestasi akademik dan non-akademik siswa melalui media digital.",
            'photo' => 'https://api.dicebear.com/7.x/adventurer/svg?seed=Clara',
        ]);

        // 3. Seed Sample Voter Tokens
        $classes = ['7A', '8B', '9C'];
        foreach ($classes as $class) {
            for ($i = 1; $i <= 5; $i++) {
                \App\Models\VoterToken::create([
                    'token' => "OSIS-{$class}-TEST{$i}",
                    'class' => $class,
                    'is_used' => false,
                ]);
            }
        }
    }
}
