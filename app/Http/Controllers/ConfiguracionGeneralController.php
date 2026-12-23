<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\Process\Process;
use Inertia\Inertia;

class ConfiguracionGeneralController extends Controller
{
    // Muestra la vista
    public function index()
    {
        return Inertia::render('settings/configuracionGeneral');
    }

    // Genera el backup
    public function crearBackup()
    {
        try {
            $dbName = env('DB_DATABASE');
            $dbUser = env('DB_USERNAME');
            $dbPassword = env('DB_PASSWORD');
            $dbHost = env('DB_HOST');
            $dbPort = env('DB_PORT', '3306');

            // Nombre del archivo con fecha y hora exacta
            $fileName = 'backup_' . $dbName . '_' . date('Y-m-d_H-i-s') . '.sql';
            
            // Ruta dentro de tu proyecto (PC/Servidor)
            $backupDir = storage_path('app/backups');
            $backupPath = $backupDir . '/' . $fileName;

            // Crear la carpeta si no existe
            if (!file_exists($backupDir)) {
                mkdir($backupDir, 0755, true);
            }

            // Detectar si es Windows para usar la ruta de XAMPP automáticamente
            $mysqldumpPath = 'mysqldump'; // Por defecto (Linux/Mac o PATH configurado)
            if (strtoupper(substr(PHP_OS, 0, 3)) === 'WIN') {
                $xamppDump = 'C:\\xampp\\mysql\\bin\\mysqldump.exe';
                if (file_exists($xamppDump)) {
                    $mysqldumpPath = $xamppDump;
                }
            }

            // Construir el comando de forma segura
            $command = sprintf(
                '"%s" --user=%s --password=%s --host=%s --port=%s %s > "%s"',
                $mysqldumpPath,
                escapeshellarg($dbUser),
                escapeshellarg($dbPassword),
                escapeshellarg($dbHost),
                escapeshellarg($dbPort),
                escapeshellarg($dbName),
                $backupPath
            );

            // Ejecutar el proceso
            $process = Process::fromShellCommandline($command);
            $process->run();

            if (!$process->isSuccessful()) {
                throw new \Exception("Error al crear el backup: " . $process->getErrorOutput());
            }

            // Redirigir con mensaje de éxito
            return back()->with('success', '¡Backup creado exitosamente! Ruta: ' . $backupPath);

        } catch (\Exception $e) {
            Log::error('Error en backup de BD: ' . $e->getMessage());
            return back()->with('error', 'Error al crear el backup: ' . $e->getMessage());
        }
    }
}